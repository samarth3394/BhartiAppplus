import hmac
import hashlib
import json
from typing import Optional
from urllib.parse import urlencode
import requests
from fastapi import APIRouter, Request, Depends, HTTPException, Header, Response
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session
import os

from models import Issue
from dependencies import get_db

router = APIRouter(tags=["github"])

def verify_signature(payload: bytes, signature_header: str, secret: str):
    if not signature_header:
        raise HTTPException(status_code=403, detail="x-hub-signature-256 header is missing!")
    
    hash_object = hmac.new(secret.encode('utf-8'), msg=payload, digestmod=hashlib.sha256)
    expected_signature = "sha256=" + hash_object.hexdigest()
    
    if not hmac.compare_digest(expected_signature, signature_header):
        raise HTTPException(status_code=403, detail="Request signatures didn't match!")

@router.post("/api/github/webhook")
async def github_webhook(
    request: Request,
    x_hub_signature_256: str = Header(None),
    db: Session = Depends(get_db)
):
    # Try to verify payload if a webhook secret is configured
    # In a multi-tenant app, this might come from the App.settings, but for simplicity we use an env var
    webhook_secret = os.environ.get("GITHUB_WEBHOOK_SECRET")
    
    payload = await request.body()
    if webhook_secret:
        verify_signature(payload, x_hub_signature_256, webhook_secret)
        
    event = request.headers.get("x-github-event")
    
    if event == "pull_request":
        data = json.loads(payload)
        action = data.get("action")
        pr = data.get("pull_request", {})
        
        # We look for issue IDs in the branch name, e.g. "feature/BAP-123"
        # Or in the PR body. For this implementation, we will search for an issue 
        # where github_branch_name == PR's branch name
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
                    "updated_issue_id": issue.id,
                    "status": issue.status,
                }

    return {"message": "Webhook processed successfully"}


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
async def github_oauth_callback(code: str, response: Response):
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

    frontend_url = os.environ.get("FRONTEND_URL", "http://localhost:3000")
    redirect = RedirectResponse(f"{frontend_url}/onboarding?step=2&github_connected=1")
    redirect.set_cookie(key="github_token", value=access_token, httponly=True, max_age=60 * 60 * 24 * 7, path="/")
    return redirect


@router.get("/api/github/repos")
async def list_github_repos(
    request: Request,
    username: Optional[str] = None,
    token: Optional[str] = None,
):
    """Fetch repositories from GitHub via OAuth token cookie, provided token, or public username."""
    auth_token = token or request.cookies.get("github_token")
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
