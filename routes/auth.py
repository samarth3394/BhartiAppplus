import os
from fastapi import APIRouter, Request, Depends, HTTPException, status, Response
from fastapi.responses import HTMLResponse, RedirectResponse
from fastapi.templating import Jinja2Templates
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr
from models import User, utc_now
from dependencies import (
    get_db, get_current_user, get_current_user_optional, 
    verify_password, get_password_hash, create_access_token,
    get_user_app_role, get_role_permissions
)

router = APIRouter(tags=["auth"])
templates = Jinja2Templates(directory="templates")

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

# --- APIs ---


# --- APIs ---
@router.post("/api/auth/register", status_code=status.HTTP_201_CREATED)
async def register(data: RegisterRequest, response: Response, db: Session = Depends(get_db)):
    if len(data.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
        
    existing = db.query(User).filter(User.email == data.email.lower()).first()
    if existing:
        raise HTTPException(status_code=409, detail="Email already registered")

    user = User(
        email=data.email.lower(),
        password_hash=get_password_hash(data.password),
        full_name=data.full_name,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    # Auto login (clear any stale app/workspace cookies from a previous session)
    access_token = create_access_token(data={"sub": str(user.id)})
    response.set_cookie(key="access_token", value=access_token, httponly=True, samesite="lax", secure=bool(os.getenv("VERCEL") or os.getenv("PRODUCTION")), max_age=60*60*24*7, path="/")
    response.delete_cookie("current_app_id", path="/")
    response.delete_cookie("current_workspace_id", path="/")
    
    return {"message": "Registration successful", "user": user.to_dict()}

@router.post("/api/auth/login")
async def login(data: LoginRequest, response: Response, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email.lower()).first()
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    user.last_login = utc_now()
    db.commit()

    access_token = create_access_token(data={"sub": str(user.id)})
    response.set_cookie(key="access_token", value=access_token, httponly=True, samesite="lax", secure=bool(os.getenv("VERCEL") or os.getenv("PRODUCTION")), max_age=60*60*24*7, path="/")
    response.delete_cookie("current_app_id", path="/")
    response.delete_cookie("current_workspace_id", path="/")
    
    return {"message": "Login successful", "user": user.to_dict()}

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
        if len(data.password) < 6:
            raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
        user.password_hash = get_password_hash(data.password)
    
    db.commit()
    db.refresh(user)
    return {"message": "Profile updated successfully", "user": user.to_dict()}

from models import WorkspaceMember, AppMember

@router.post("/api/auth/accept-invite")
async def accept_invite(data: AcceptInviteRequest, response: Response, db: Session = Depends(get_db)):
    if len(data.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
        
    # Search in WorkspaceMember
    ws_member = db.query(WorkspaceMember).filter(WorkspaceMember.invite_token == data.token).first()
    app_member = db.query(AppMember).filter(AppMember.invite_token == data.token).first()
    
    if not ws_member and not app_member:
        raise HTTPException(status_code=404, detail="Invalid or expired invite token")
        
    member = ws_member or app_member
    
    if member.accepted_at:
        raise HTTPException(status_code=400, detail="Invite already accepted")

    # Check if user already exists with this email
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
        # If they exist, optionally update full name and password if they provide it
        if data.full_name:
            user.full_name = data.full_name
        if data.password:
            user.password_hash = get_password_hash(data.password)
        db.commit()
        db.refresh(user)

    # Link member to user
    member.user_id = user.id
    member.accepted_at = utc_now()
    member.invite_token = None # clear token after use
    db.commit()

    # Auto login
    access_token = create_access_token(data={"sub": str(user.id)})
    response.set_cookie(key="access_token", value=access_token, httponly=True, samesite="lax", secure=bool(os.getenv("VERCEL") or os.getenv("PRODUCTION")), max_age=60*60*24*7, path="/")
    
    return {"message": "Invite accepted and registered successfully", "user": user.to_dict()}


# --- Forgot / Reset Password Flow ---

import secrets
import time
from services.email_service import send_email

_PASSWORD_RESET_TOKENS: dict[str, tuple[str, float]] = {}


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str


@router.post("/api/auth/forgot-password")
async def forgot_password(data: ForgotPasswordRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email.lower()).first()
    if not user:
        # Always return generic success message to avoid account enumeration
        return {"message": "If an account exists for that email, a reset link has been sent.", "email_sent": False}

    token = secrets.token_urlsafe(32)
    _PASSWORD_RESET_TOKENS[token] = (str(user.id), time.time() + 3600)
    frontend_url = os.getenv("FRONTEND_URL", "http://localhost:3000")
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
    if len(data.new_password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
    entry = _PASSWORD_RESET_TOKENS.pop(data.token, None)
    if not entry:
        raise HTTPException(status_code=400, detail="Invalid or expired reset token")
    user_id, expires_at = entry
    if time.time() > expires_at:
        raise HTTPException(status_code=400, detail="Reset token has expired")

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.password_hash = get_password_hash(data.new_password)
    db.commit()
    return {"message": "Password reset successfully. You can now log in."}
