import hmac
import hashlib
import json
import secrets
from typing import Optional
from urllib.parse import urlencode
import requests
from fastapi import APIRouter, Request, Depends, HTTPException, Header, Response
from fastapi.responses import RedirectResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy.orm.attributes import flag_modified
import os

from models import App, AppErrorLog, Issue
from dependencies import get_db, get_current_user
from routes.dashboard import _get_current_app
from services.crypto_utils import encrypt_secret, decrypt_secret
from services.log_stream import publish_log_event

router = APIRouter(tags=["github"])

def verify_signature(payload: bytes, signature_header: str, secret: str):
    if not signature_header:
        raise HTTPException(status_code=403, detail="x-hub-signature-256 header is missing!")
    
    hash_object = hmac.new(secret.encode('utf-8'), msg=payload, digestmod=hashlib.sha256)
    expected_signature = "sha256=" + hash_object.hexdigest()
    
    if not hmac.compare_digest(expected_signature, signature_header):
        raise HTTPException(status_code=403, detail="Request signatures didn't match!")

def _find_app_for_webhook(db: Session, app_id: Optional[str], repo_data: dict) -> Optional[App]:
    if app_id:
        found = db.query(App).filter(App.id == app_id).first()
        if found:
            return found
    full_name = (repo_data.get("full_name") or "").strip().lower()
    html_url = (repo_data.get("html_url") or "").strip().lower().rstrip("/")
    if not full_name and not html_url:
        return None
    for candidate in db.query(App).filter(App.github_repo.isnot(None)).all():
        repo_val = (candidate.github_repo or "").strip().lower().rstrip("/")
        if repo_val and (
            repo_val == full_name
            or repo_val == html_url
            or repo_val.endswith(f"/{full_name}")
        ):
            return candidate
    return None


def _log_ci_event(
    db: Session,
    app: App,
    level: str,
    severity: str,
    status_code: int,
    message: str,
    url: str,
    branch: Optional[str],
    commit_sha: Optional[str],
    event_name: str,
    extra: dict,
) -> AppErrorLog:
    entry = AppErrorLog(
        app_id=app.id,
        message=message[:1000],
        stack_trace=json.dumps(extra, indent=2, default=str)[:4000],
        url=url[:500],
        environment="development",
        level=level,
        severity=severity,
        status_code=status_code,
        branch=(branch or "")[:120] or None,
        commit_sha=(commit_sha or "")[:64] or None,
        status="open",
        fingerprint=hashlib.sha256(f"{app.id}:github:{event_name}:{branch}:{commit_sha}:{message}".encode()).hexdigest()[:32],
        metadata_json={"source": "github_webhook", "event": event_name, "environment": "development", **extra},
    )
    db.add(entry)
    db.commit()
    try:
        publish_log_event(app.id, "development", entry.to_dict())
    except Exception:
        pass
    return entry


@router.post("/api/github/webhook")
async def github_webhook(
    request: Request,
    app_id: Optional[str] = None,
    x_hub_signature_256: str = Header(None),
    db: Session = Depends(get_db)
):
    payload = await request.body()
    try:
        data = json.loads(payload) if payload else {}
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid JSON payload")

    repo_data = data.get("repository") or {}
    target_app = _find_app_for_webhook(db, app_id, repo_data)

    # Prefer per-app encrypted webhook secret, fallback to global env var
    per_app_secret = None
    if target_app and isinstance(target_app.settings, dict):
        per_app_secret = decrypt_secret(target_app.settings.get("github_webhook_secret"))
    webhook_secret = per_app_secret or os.environ.get("GITHUB_WEBHOOK_SECRET")

    if webhook_secret:
        verify_signature(payload, x_hub_signature_256, webhook_secret)

    event = (request.headers.get("x-github-event") or "").strip().lower()

    if event == "pull_request":
        action = data.get("action")
        pr = data.get("pull_request", {})
        branch_name = pr.get("head", {}).get("ref")
        merged = pr.get("merged", False)

        if branch_name:
            issue = db.query(Issue).filter(Issue.github_branch_name == branch_name).first()
            if issue:
                if pr.get("html_url"):
                    issue.github_pr_url = pr.get("html_url")
                if action == "closed" and merged:
                    issue.status = "done"
                elif action in ("opened", "reopened", "ready_for_review"):
                    issue.status = "review"
                db.commit()
                return {
                    "message": "Webhook processed successfully",
                    "event": event,
                    "updated_issue_id": issue.id,
                    "status": issue.status,
                }

    elif event == "push" and target_app:
        ref = data.get("ref") or ""
        branch = ref.replace("refs/heads/", "") if ref.startswith("refs/heads/") else ref
        head_commit = data.get("head_commit") or {}
        commit_sha = head_commit.get("id") or data.get("after") or ""
        commit_msg = (head_commit.get("message") or "").splitlines()[0] if head_commit.get("message") else "Push event"
        pusher = (data.get("pusher") or {}).get("name") or "unknown"
        commits_count = len(data.get("commits") or [])
        log = _log_ci_event(
            db,
            target_app,
            level="info",
            severity="low",
            status_code=200,
            message=f"[GitHub Push] {branch}: {commit_msg} ({commits_count} commit(s) by {pusher})",
            url=head_commit.get("url") or repo_data.get("html_url") or "/github/push",
            branch=branch,
            commit_sha=commit_sha,
            event_name="push",
            extra={"pusher": pusher, "commits_count": commits_count, "repo": repo_data.get("full_name")},
        )
        return {"message": "Push event logged", "event": event, "log_id": log.id}

    elif event == "workflow_run" and target_app:
        wf = data.get("workflow_run") or {}
        conclusion = (wf.get("conclusion") or "").lower()
        if conclusion in ("failure", "timed_out", "cancelled"):
            wf_name = wf.get("name") or "GitHub Actions Workflow"
            branch = wf.get("head_branch") or ""
            commit_sha = wf.get("head_sha") or ""
            log = _log_ci_event(
                db,
                target_app,
                level="error",
                severity="high",
                status_code=500,
                message=f"[CI Failure] {wf_name} ({conclusion}) on {branch}",
                url=wf.get("html_url") or repo_data.get("html_url") or "/github/actions",
                branch=branch,
                commit_sha=commit_sha,
                event_name="workflow_run",
                extra={"workflow": wf_name, "conclusion": conclusion, "run_id": wf.get("id"), "repo": repo_data.get("full_name")},
            )
            return {"message": "Workflow failure logged to dev monitoring", "event": event, "log_id": log.id}

    elif event == "check_suite" and target_app:
        cs = data.get("check_suite") or {}
        conclusion = (cs.get("conclusion") or "").lower()
        if conclusion in ("failure", "timed_out", "cancelled"):
            branch = cs.get("head_branch") or ""
            commit_sha = cs.get("head_sha") or ""
            app_name = (cs.get("app") or {}).get("name") or "CI Check"
            log = _log_ci_event(
                db,
                target_app,
                level="error",
                severity="high",
                status_code=500,
                message=f"[Check Suite Failed] {app_name} ({conclusion}) on {branch}",
                url=repo_data.get("html_url") or "/github/checks",
                branch=branch,
                commit_sha=commit_sha,
                event_name="check_suite",
                extra={"check_app": app_name, "conclusion": conclusion, "suite_id": cs.get("id"), "repo": repo_data.get("full_name")},
            )
            return {"message": "Check suite failure logged to dev monitoring", "event": event, "log_id": log.id}

    return {"message": "Webhook processed successfully", "event": event}


class GitHubConfigRequest(BaseModel):
    github_repo: Optional[str] = None
    github_token: Optional[str] = None
    github_installation_id: Optional[str] = None
    webhook_secret: Optional[str] = None


@router.get("/api/github/config")
async def get_github_config(
    request: Request,
    db: Session = Depends(get_db),
    user=Depends(get_current_user),
):
    app = _get_current_app(db, user, request.cookies.get("current_app_id"))
    if not app:
        raise HTTPException(status_code=400, detail="No app selected")
    settings = dict(app.settings or {})
    webhook_url = str(request.base_url).rstrip("/") + f"/api/github/webhook?app_id={app.id}"
    return {
        "app_id": app.id,
        "github_repo": app.github_repo,
        "github_installation_id": settings.get("github_installation_id"),
        "has_token": bool(settings.get("github_token")),
        "token_encrypted": isinstance(settings.get("github_token"), str) and settings["github_token"].startswith("enc:v1:"),
        "has_webhook_secret": bool(settings.get("github_webhook_secret")),
        "webhook_url": webhook_url,
    }


@router.post("/api/github/config")
async def save_github_config(
    payload: GitHubConfigRequest,
    request: Request,
    db: Session = Depends(get_db),
    user=Depends(get_current_user),
):
    app = _get_current_app(db, user, request.cookies.get("current_app_id"))
    if not app:
        raise HTTPException(status_code=400, detail="No app selected")
    settings = dict(app.settings or {})
    if payload.github_repo is not None:
        app.github_repo = payload.github_repo.strip() or None
    if payload.github_token:
        settings["github_token"] = encrypt_secret(payload.github_token.strip())
    if payload.github_installation_id is not None:
        settings["github_installation_id"] = payload.github_installation_id.strip() or None
    if payload.webhook_secret:
        settings["github_webhook_secret"] = encrypt_secret(payload.webhook_secret.strip())
    app.settings = settings
    flag_modified(app, "settings")
    db.commit()
    return {"message": "GitHub multi-tenant config saved (secrets encrypted)"}


@router.post("/api/github/webhook-secret/rotate")
async def rotate_github_webhook_secret(
    request: Request,
    db: Session = Depends(get_db),
    user=Depends(get_current_user),
):
    app = _get_current_app(db, user, request.cookies.get("current_app_id"))
    if not app:
        raise HTTPException(status_code=400, detail="No app selected")
    new_secret = "whsec_" + secrets.token_hex(24)
    settings = dict(app.settings or {})
    settings["github_webhook_secret"] = encrypt_secret(new_secret)
    app.settings = settings
    flag_modified(app, "settings")
    db.commit()
    return {
        "message": "Per-app webhook secret rotated and stored encrypted",
        "webhook_secret": new_secret,
        "webhook_url": str(request.base_url).rstrip("/") + f"/api/github/webhook?app_id={app.id}",
    }


@router.get("/api/github/oauth/status")
async def github_oauth_status(request: Request):
    client_id = os.environ.get("GITHUB_CLIENT_ID")
    client_secret = os.environ.get("GITHUB_CLIENT_SECRET")
    has_token = bool(request.cookies.get("github_token"))
    return {
        "oauth_configured": bool(client_id and client_secret),
        "connected": has_token,
    }


@router.get("/api/github/oauth/start")
async def github_oauth_start(request: Request):
    client_id = os.environ.get("GITHUB_CLIENT_ID")
    if not client_id:
        raise HTTPException(status_code=400, detail="GITHUB_CLIENT_ID is not configured")
    redirect_uri = str(request.base_url).rstrip("/") + "/api/github/oauth/callback"
    params = urlencode({
        "client_id": client_id,
        "redirect_uri": redirect_uri,
        "scope": "repo read:user",
    })
    return RedirectResponse(f"https://github.com/login/oauth/authorize?{params}")


@router.get("/api/github/oauth/callback")
async def github_oauth_callback(request: Request, code: str, response: Response):
    client_id = os.environ.get("GITHUB_CLIENT_ID")
    client_secret = os.environ.get("GITHUB_CLIENT_SECRET")
    if not client_id or not client_secret:
        raise HTTPException(status_code=400, detail="GitHub OAuth is not configured")

    token_res = requests.post(
        "https://github.com/login/oauth/access_token",
        headers={"Accept": "application/json"},
        data={
            "client_id": client_id,
            "client_secret": client_secret,
            "code": code,
        },
        timeout=10,
    )
    token_data = token_res.json()
    access_token = token_data.get("access_token")
    if not access_token:
        raise HTTPException(status_code=400, detail="Failed to obtain GitHub access token")

    frontend_url = (
        os.environ.get("FRONTEND_URL")
        or request.headers.get("origin")
        or str(request.base_url).rstrip("/").replace(":5000", ":3000")
    ).rstrip("/")
    redirect = RedirectResponse(f"{frontend_url}/onboarding?step=2&github_connected=1")
    redirect.set_cookie(
        key="github_token",
        value=encrypt_secret(access_token) or "",
        httponly=True,
        samesite="lax",
        secure=bool(os.environ.get("VERCEL") or os.environ.get("PRODUCTION")),
        max_age=60 * 60 * 24 * 7,
        path="/",
    )
    return redirect


@router.get("/api/github/repos")
async def list_github_repos(
    request: Request,
    username: Optional[str] = None,
    token: Optional[str] = None,
):
    """Fetch repositories from GitHub via OAuth token cookie, provided token, or public username."""
    cookie_token = decrypt_secret(request.cookies.get("github_token"))
    auth_token = token or cookie_token
    headers = {"Accept": "application/vnd.github+json", "User-Agent": "BREXAL-App"}
    if auth_token:
        headers["Authorization"] = f"Bearer {auth_token}"
        url = "https://api.github.com/user/repos?sort=updated&per_page=30"
    elif username and username.strip():
        url = f"https://api.github.com/users/{username.strip()}/repos?sort=updated&per_page=30"
    else:
        raise HTTPException(status_code=400, detail="Provide a GitHub username or connect GitHub OAuth")

    try:
        res = requests.get(url, headers=headers, timeout=10)
    except requests.RequestException as exc:
        raise HTTPException(status_code=502, detail=f"GitHub API request failed: {exc}")

    if res.status_code == 404:
        raise HTTPException(status_code=404, detail="GitHub user not found")
    if res.status_code == 401:
        raise HTTPException(status_code=401, detail="Invalid or expired GitHub token")
    if not res.ok:
        raise HTTPException(status_code=res.status_code, detail="Failed to fetch repositories from GitHub")

    raw_repos = res.json()
    repos = [
        {
            "id": r.get("id"),
            "name": r.get("name"),
            "full_name": r.get("full_name"),
            "description": r.get("description") or "",
            "html_url": r.get("html_url"),
            "private": bool(r.get("private")),
            "default_branch": r.get("default_branch") or "main",
            "language": r.get("language") or "",
            "updated_at": r.get("updated_at"),
        }
        for r in raw_repos
    ]
    owner_info = None
    if raw_repos and isinstance(raw_repos, list) and raw_repos[0].get("owner"):
        owner_info = {
            "login": raw_repos[0]["owner"].get("login"),
            "avatar_url": raw_repos[0]["owner"].get("avatar_url"),
        }
    return {"repos": repos, "owner": owner_info}
