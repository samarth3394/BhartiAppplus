import hashlib
import os
import secrets
import threading
import time
from datetime import timedelta
from urllib.parse import urlencode

import requests
from fastapi import APIRouter, Request, Depends, HTTPException, status, Response
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, EmailStr
from jose import JWTError, jwt
from sqlalchemy.orm import Session

from models import User, App, WorkspaceMember, AppMember, utc_now
from dependencies import (
    get_db,
    get_current_user,
    verify_password,
    get_password_hash,
    create_access_token,
    get_user_app_role,
    get_role_permissions,
    SECRET_KEY,
    ALGORITHM,
)
from services.email_service import send_email

router = APIRouter(tags=["auth"])

# --- Brute-Force Rate Limiter (Sliding Window) ---
_AUTH_RATE_LOCK = threading.Lock()
_AUTH_RATE_BUCKETS: dict[str, list[float]] = {}


def _client_ip(request: Request) -> str:
    fwd = request.headers.get("x-forwarded-for")
    if fwd:
        return fwd.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def _check_auth_rate_limit(key: str, max_attempts: int, window_sec: float = 60.0) -> None:
    now = time.time()
    cutoff = now - window_sec
    with _AUTH_RATE_LOCK:
        hits = [t for t in _AUTH_RATE_BUCKETS.get(key, []) if t >= cutoff]
        if len(hits) >= max_attempts:
            _AUTH_RATE_BUCKETS[key] = hits
            raise HTTPException(
                status_code=429,
                detail="Too many attempts. Please wait a minute and try again.",
            )
        hits.append(now)
        _AUTH_RATE_BUCKETS[key] = hits


# --- Signed Stateless Token Helpers (Survive Server Restarts) ---
def _password_fingerprint(password_hash: str) -> str:
    return hashlib.sha256((password_hash or "").encode("utf-8")).hexdigest()[:16]


def _create_signed_token(payload: dict, expires_minutes: int) -> str:
    return create_access_token(data=payload, expires_delta=timedelta(minutes=expires_minutes))


def _decode_signed_token(token: str, expected_purpose: str) -> dict:
    try:
        data = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError:
        raise HTTPException(status_code=400, detail="Invalid or expired token")
    if data.get("purpose") != expected_purpose:
        raise HTTPException(status_code=400, detail="Invalid token purpose")
    return data


def _set_auth_cookie(response: Response, user: User) -> None:
    access_token = create_access_token(data={"sub": str(user.id)})
    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        samesite="lax",
        secure=bool(os.getenv("VERCEL") or os.getenv("PRODUCTION")),
        max_age=60 * 60 * 24 * 7,
        path="/",
    )
    response.delete_cookie("current_app_id", path="/")
    response.delete_cookie("current_workspace_id", path="/")


def _user_has_any_app(db: Session, user: User) -> bool:
    if db.query(App).filter(App.owner_id == user.id).first():
        return True
    if db.query(AppMember).filter(AppMember.user_id == user.id).first():
        return True
    ws_member = db.query(WorkspaceMember).filter(WorkspaceMember.user_id == user.id).first()
    if ws_member and db.query(App).filter(App.workspace_id == ws_member.workspace_id).first():
        return True
    return False


def _send_verification_email(user: User) -> dict:
    verify_token = _create_signed_token(
        {"sub": str(user.id), "email": user.email, "purpose": "email_verify"},
        expires_minutes=60 * 24,
    )
    frontend_url = os.getenv("FRONTEND_URL", "http://localhost:3000").rstrip("/")
    verify_link = f"{frontend_url}/verify-email?token={verify_token}"
    return send_email(
        to_email=user.email,
        subject="Verify your BREXAL email",
        html_body=(
            f"<p>Welcome to BREXAL, {user.full_name}!</p>"
            f"<p>Please verify your email address (valid for 24 hours):</p>"
            f"<p><a href='{verify_link}'>{verify_link}</a></p>"
        ),
        text_body=f"Verify your BREXAL email: {verify_link}",
    )


def _find_or_create_oauth_user(
    db: Session,
    email: str,
    full_name: str,
    avatar_url: str | None = None,
) -> User:
    normalized = email.strip().lower()
    user = db.query(User).filter(User.email == normalized).first()
    if user:
        if avatar_url and not user.avatar_url:
            user.avatar_url = avatar_url
        user.last_login = utc_now()
        db.commit()
        db.refresh(user)
        return user

    user = User(
        email=normalized,
        password_hash=get_password_hash(secrets.token_urlsafe(32)),
        full_name=full_name.strip() or normalized.split("@")[0],
        avatar_url=avatar_url,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


# --- Schemas ---
class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    full_name: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class AcceptInviteRequest(BaseModel):
    token: str
    password: str
    full_name: str


class UpdateProfileRequest(BaseModel):
    full_name: str
    avatar_url: str | None = None
    password: str | None = None


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str


# --- Core Email/Password APIs ---
@router.post("/api/auth/register", status_code=status.HTTP_201_CREATED)
async def register(data: RegisterRequest, request: Request, response: Response, db: Session = Depends(get_db)):
    _check_auth_rate_limit(f"register:{_client_ip(request)}", max_attempts=6, window_sec=60.0)
    if len(data.password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters")

    existing = db.query(User).filter(User.email == data.email.lower()).first()
    if existing:
        raise HTTPException(status_code=409, detail="Email already registered")

    user = User(
        email=data.email.lower(),
        password_hash=get_password_hash(data.password),
        full_name=data.full_name.strip(),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    mail_result = _send_verification_email(user)
    _set_auth_cookie(response, user)
    return {
        "message": "Registration successful",
        "user": user.to_dict(),
        "verification_email_sent": mail_result.get("sent", False),
    }


@router.post("/api/auth/login")
async def login(data: LoginRequest, request: Request, response: Response, db: Session = Depends(get_db)):
    _check_auth_rate_limit(f"login:{_client_ip(request)}:{data.email.lower()}", max_attempts=10, window_sec=60.0)
    user = db.query(User).filter(User.email == data.email.lower()).first()
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    user.last_login = utc_now()
    db.commit()
    _set_auth_cookie(response, user)
    return {
        "message": "Login successful",
        "user": user.to_dict(),
        "has_app": _user_has_any_app(db, user),
    }


@router.post("/api/auth/logout")
async def logout(response: Response, user: User = Depends(get_current_user)):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("current_app_id", path="/")
    response.delete_cookie("current_workspace_id", path="/")
    return {"message": "Logged out successfully"}


@router.get("/api/auth/me")
async def me(request: Request, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    app_id = request.cookies.get("current_app_id")
    role = get_user_app_role(db, user, app_id)
    rbac = get_role_permissions(role)
    return {
        "user": user.to_dict(),
        "role": rbac["role"],
        "role_label": rbac["label"],
        "allowed_routes": rbac["allowed_routes"],
        "permissions": rbac["permissions"],
        "app_id": app_id,
    }


@router.put("/api/auth/me")
async def update_profile(data: UpdateProfileRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if data.full_name:
        user.full_name = data.full_name
    if data.avatar_url is not None:
        user.avatar_url = data.avatar_url
    if data.password:
        if len(data.password) < 8:
            raise HTTPException(status_code=400, detail="Password must be at least 8 characters")
        user.password_hash = get_password_hash(data.password)
    db.commit()
    db.refresh(user)
    return {"message": "Profile updated successfully", "user": user.to_dict()}


@router.post("/api/auth/accept-invite")
async def accept_invite(data: AcceptInviteRequest, response: Response, db: Session = Depends(get_db)):
    if len(data.password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters")

    ws_member = db.query(WorkspaceMember).filter(WorkspaceMember.invite_token == data.token).first()
    app_member = db.query(AppMember).filter(AppMember.invite_token == data.token).first()
    if not ws_member and not app_member:
        raise HTTPException(status_code=404, detail="Invalid or expired invite token")

    member = ws_member or app_member
    if member.accepted_at:
        raise HTTPException(status_code=400, detail="Invite already accepted")

    user = db.query(User).filter(User.email == member.invite_email.lower()).first()
    if not user:
        user = User(
            email=member.invite_email.lower(),
            password_hash=get_password_hash(data.password),
            full_name=data.full_name,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    else:
        if data.full_name:
            user.full_name = data.full_name
        if data.password:
            user.password_hash = get_password_hash(data.password)
        db.commit()
        db.refresh(user)

    member.user_id = user.id
    member.accepted_at = utc_now()
    member.invite_token = None
    db.commit()

    _set_auth_cookie(response, user)
    return {"message": "Invite accepted and registered successfully", "user": user.to_dict()}


# --- Email Verification APIs ---
@router.get("/api/auth/verify-email")
async def verify_email(token: str, db: Session = Depends(get_db)):
    data = _decode_signed_token(token, "email_verify")
    user = db.query(User).filter(User.id == data.get("sub")).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return {"verified": True, "email": user.email, "message": "Email verified successfully!"}


@router.post("/api/auth/resend-verification")
async def resend_verification(request: Request, user: User = Depends(get_current_user)):
    _check_auth_rate_limit(f"verify:{_client_ip(request)}:{user.email}", max_attempts=3, window_sec=60.0)
    mail_result = _send_verification_email(user)
    return {
        "message": "Verification email sent." if mail_result.get("sent") else "Email provider not configured in .env.",
        "email_sent": mail_result.get("sent", False),
        "provider": mail_result.get("provider"),
    }


# --- Forgot / Reset Password (Stateless Signed JWT) ---
@router.post("/api/auth/forgot-password")
async def forgot_password(data: ForgotPasswordRequest, request: Request, db: Session = Depends(get_db)):
    _check_auth_rate_limit(f"forgot:{_client_ip(request)}:{data.email.lower()}", max_attempts=5, window_sec=60.0)
    user = db.query(User).filter(User.email == data.email.lower()).first()
    if not user:
        return {"message": "If an account exists for that email, a reset link has been sent.", "email_sent": False}

    token = _create_signed_token(
        {
            "sub": str(user.id),
            "purpose": "password_reset",
            "pwv": _password_fingerprint(user.password_hash),
        },
        expires_minutes=60,
    )
    frontend_url = os.getenv("FRONTEND_URL", "http://localhost:3000").rstrip("/")
    reset_link = f"{frontend_url}/reset-password?token={token}"
    mail_result = send_email(
        to_email=user.email,
        subject="Reset your BREXAL password",
        html_body=f"<p>Click to reset your BREXAL password (valid for 1 hour):</p><p><a href='{reset_link}'>{reset_link}</a></p>",
        text_body=f"Reset your BREXAL password (valid 1 hour): {reset_link}",
    )
    return {
        "message": "If an account exists for that email, a reset link has been sent.",
        "email_sent": mail_result.get("sent", False),
        "provider": mail_result.get("provider"),
    }


@router.post("/api/auth/reset-password")
async def reset_password(data: ResetPasswordRequest, db: Session = Depends(get_db)):
    if len(data.new_password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters")
    payload = _decode_signed_token(data.token, "password_reset")
    user = db.query(User).filter(User.id == payload.get("sub")).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    # Auto-invalidate once password has already been changed
    if payload.get("pwv") != _password_fingerprint(user.password_hash):
        raise HTTPException(status_code=400, detail="Reset token has already been used or invalidated")

    user.password_hash = get_password_hash(data.new_password)
    db.commit()
    return {"message": "Password reset successfully. You can now log in."}


# --- Real Google & GitHub OAuth Login/Register ---
@router.get("/api/auth/oauth/providers")
async def oauth_providers():
    return {
        "google": bool(os.getenv("GOOGLE_CLIENT_ID") and os.getenv("GOOGLE_CLIENT_SECRET")),
        "github": bool(os.getenv("GITHUB_CLIENT_ID") and os.getenv("GITHUB_CLIENT_SECRET")),
    }


@router.get("/api/auth/oauth/google/start")
async def google_oauth_start(request: Request):
    client_id = os.getenv("GOOGLE_CLIENT_ID")
    frontend_url = os.getenv("FRONTEND_URL", "http://localhost:3000").rstrip("/")
    if not client_id or not os.getenv("GOOGLE_CLIENT_SECRET"):
        return RedirectResponse(f"{frontend_url}/login?error=google_oauth_not_configured")

    redirect_uri = str(request.base_url).rstrip("/") + "/api/auth/oauth/google/callback"
    params = urlencode({
        "client_id": client_id,
        "redirect_uri": redirect_uri,
        "response_type": "code",
        "scope": "openid email profile",
        "access_type": "online",
        "prompt": "select_account",
    })
    return RedirectResponse(f"https://accounts.google.com/o/oauth2/v2/auth?{params}")


@router.get("/api/auth/oauth/google/callback")
async def google_oauth_callback(request: Request, code: str = "", error: str = "", db: Session = Depends(get_db)):
    frontend_url = os.getenv("FRONTEND_URL", "http://localhost:3000").rstrip("/")
    if error or not code:
        return RedirectResponse(f"{frontend_url}/login?error=google_auth_cancelled")

    client_id = os.getenv("GOOGLE_CLIENT_ID")
    client_secret = os.getenv("GOOGLE_CLIENT_SECRET")
    if not client_id or not client_secret:
        return RedirectResponse(f"{frontend_url}/login?error=google_oauth_not_configured")

    redirect_uri = str(request.base_url).rstrip("/") + "/api/auth/oauth/google/callback"
    try:
        token_res = requests.post(
            "https://oauth2.googleapis.com/token",
            data={
                "code": code,
                "client_id": client_id,
                "client_secret": client_secret,
                "redirect_uri": redirect_uri,
                "grant_type": "authorization_code",
            },
            timeout=10,
        )
        access_token = token_res.json().get("access_token")
        if not access_token:
            return RedirectResponse(f"{frontend_url}/login?error=google_token_failed")

        profile_res = requests.get(
            "https://www.googleapis.com/oauth2/v2/userinfo",
            headers={"Authorization": f"Bearer {access_token}"},
            timeout=10,
        )
        profile = profile_res.json()
        email = profile.get("email")
        if not email:
            return RedirectResponse(f"{frontend_url}/login?error=google_email_missing")
    except Exception:
        return RedirectResponse(f"{frontend_url}/login?error=google_oauth_failed")

    user = _find_or_create_oauth_user(
        db,
        email=email,
        full_name=profile.get("name") or email.split("@")[0],
        avatar_url=profile.get("picture"),
    )
    target = "/dashboard" if _user_has_any_app(db, user) else "/onboarding"
    redirect = RedirectResponse(f"{frontend_url}{target}")
    _set_auth_cookie(redirect, user)
    return redirect


@router.get("/api/auth/oauth/github/start")
async def github_oauth_start(request: Request):
    client_id = os.getenv("GITHUB_CLIENT_ID")
    frontend_url = os.getenv("FRONTEND_URL", "http://localhost:3000").rstrip("/")
    if not client_id or not os.getenv("GITHUB_CLIENT_SECRET"):
        return RedirectResponse(f"{frontend_url}/login?error=github_oauth_not_configured")

    redirect_uri = str(request.base_url).rstrip("/") + "/api/auth/oauth/github/callback"
    params = urlencode({
        "client_id": client_id,
        "redirect_uri": redirect_uri,
        "scope": "read:user user:email",
    })
    return RedirectResponse(f"https://github.com/login/oauth/authorize?{params}")


@router.get("/api/auth/oauth/github/callback")
async def github_oauth_callback(request: Request, code: str = "", error: str = "", db: Session = Depends(get_db)):
    frontend_url = os.getenv("FRONTEND_URL", "http://localhost:3000").rstrip("/")
    if error or not code:
        return RedirectResponse(f"{frontend_url}/login?error=github_auth_cancelled")

    client_id = os.getenv("GITHUB_CLIENT_ID")
    client_secret = os.getenv("GITHUB_CLIENT_SECRET")
    if not client_id or not client_secret:
        return RedirectResponse(f"{frontend_url}/login?error=github_oauth_not_configured")

    try:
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
        access_token = token_res.json().get("access_token")
        if not access_token:
            return RedirectResponse(f"{frontend_url}/login?error=github_token_failed")

        gh_headers = {
            "Authorization": f"Bearer {access_token}",
            "Accept": "application/vnd.github+json",
            "User-Agent": "BREXAL-App",
        }
        user_data = requests.get("https://api.github.com/user", headers=gh_headers, timeout=10).json()
        email = user_data.get("email")
        if not email:
            emails = requests.get("https://api.github.com/user/emails", headers=gh_headers, timeout=10).json()
            if isinstance(emails, list):
                primary = next((e for e in emails if e.get("primary") and e.get("verified")), None)
                fallback = next((e for e in emails if e.get("email")), None)
                email = (primary or fallback or {}).get("email")
        if not email:
            return RedirectResponse(f"{frontend_url}/login?error=github_email_missing")
    except Exception:
        return RedirectResponse(f"{frontend_url}/login?error=github_oauth_failed")

    user = _find_or_create_oauth_user(
        db,
        email=email,
        full_name=user_data.get("name") or user_data.get("login") or email.split("@")[0],
        avatar_url=user_data.get("avatar_url"),
    )
    target = "/dashboard" if _user_has_any_app(db, user) else "/onboarding"
    redirect = RedirectResponse(f"{frontend_url}{target}")
    _set_auth_cookie(redirect, user)
    return redirect
