import os
from datetime import datetime, timedelta, timezone
from fastapi import Request, HTTPException, Depends, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
import bcrypt
from sqlalchemy.orm import Session
from models import User
from config import Config

# --- Database Dependency ---
def get_db():
    from database import db_session
    db = db_session()
    try:
        yield db
    finally:
        db.close()

# --- Security & JWT Config ---
SECRET_KEY = Config.SECRET_KEY or "dev-secret-key"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7 # 7 days

def verify_password(plain_password, hashed_password):
    if isinstance(plain_password, str):
        plain_password = plain_password.encode('utf-8')
    if isinstance(hashed_password, str):
        hashed_password = hashed_password.encode('utf-8')
    try:
        return bcrypt.checkpw(plain_password, hashed_password)
    except Exception:
        return False

def get_password_hash(password):
    if isinstance(password, str):
        password = password.encode('utf-8')
    return bcrypt.hashpw(password, bcrypt.gensalt()).decode('utf-8')

def create_access_token(data: dict, expires_delta: timedelta = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(days=7)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

# --- Authentication Dependency ---
def get_current_user(request: Request, db: Session = Depends(get_db)):
    """Extract JWT from HTTP-only cookie and return the user."""
    token = request.cookies.get("access_token")
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Optional: Strip 'Bearer ' if present
    if token.startswith("Bearer "):
        token = token.split(" ")[1]

    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    except JWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
        
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
        
    # We can attach the active app_id to the user object temporarily if needed
    user.current_app_id = request.cookies.get("current_app_id")
    
    return user

def get_current_user_optional(request: Request, db: Session = Depends(get_db)):
    """Extract JWT from cookie, return None if not present (useful for templates)."""
    token = request.cookies.get("access_token")
    if not token:
        return None
    if token.startswith("Bearer "):
        token = token.split(" ")[1]
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id:
            user = db.query(User).filter(User.id == user_id).first()
            if user:
                user.current_app_id = request.cookies.get("current_app_id")
                return user
    except JWTError:
        pass
    return None

# --- RBAC Helpers ---
from typing import Optional
from models import RoleEnum, Workspace, WorkspaceMember, App, AppMember

ROLE_PERMISSIONS: dict[str, dict] = {
    RoleEnum.admin.value: {
        "label": "Admin",
        "allowed_routes": [
            "/dashboard",
            "/inbox",
            "/bugs",
            "/kanban",
            "/roadmap",
            "/maintenance",
            "/uptime",
            "/logs",
            "/infrastructure",
            "/ai-dashboard",
            "/teams",
            "/settings",
        ],
        "permissions": {
            "dashboard.view": True,
            "inbox.view": True,
            "bugs.view": True,
            "bugs.create": True,
            "bugs.update": True,
            "bugs.triage": True,
            "bugs.delete": True,
            "bugs.ai_fix": True,
            "kanban.view": True,
            "kanban.edit": True,
            "roadmap.view": True,
            "roadmap.edit": True,
            "roadmap.delete": True,
            "maintenance.view": True,
            "maintenance.edit": True,
            "maintenance.delete": True,
            "uptime.view": True,
            "uptime.manage": True,
            "logs.view": True,
            "logs.admin": True,
            "infrastructure.view": True,
            "infrastructure.admin": True,
            "ai_dashboard.view": True,
            "ai_dashboard.admin": True,
            "teams.view": True,
            "teams.invite": True,
            "teams.invite_admin": True,
            "teams.manage_roles": True,
            "teams.remove": True,
            "settings.view": True,
            "settings.manage": True,
            "settings.api_keys": True,
            "settings.billing": True,
            "settings.danger": True,
            "public_status.view": True,
        },
    },
    RoleEnum.project_manager.value: {
        "label": "Project Manager",
        "allowed_routes": [
            "/dashboard",
            "/inbox",
            "/bugs",
            "/kanban",
            "/roadmap",
            "/maintenance",
            "/uptime",
            "/ai-dashboard",
            "/teams",
        ],
        "permissions": {
            "dashboard.view": True,
            "inbox.view": True,
            "bugs.view": True,
            "bugs.create": True,
            "bugs.update": True,
            "bugs.triage": True,
            "bugs.delete": True,
            "bugs.ai_fix": False,
            "kanban.view": True,
            "kanban.edit": True,
            "roadmap.view": True,
            "roadmap.edit": True,
            "roadmap.delete": True,
            "maintenance.view": True,
            "maintenance.edit": True,
            "maintenance.delete": True,
            "uptime.view": True,
            "uptime.manage": False,
            "logs.view": False,
            "logs.admin": False,
            "infrastructure.view": False,
            "infrastructure.admin": False,
            "ai_dashboard.view": True,
            "ai_dashboard.admin": False,
            "teams.view": True,
            "teams.invite": True,
            "teams.invite_admin": False,
            "teams.manage_roles": False,
            "teams.remove": False,
            "settings.view": False,
            "settings.manage": False,
            "settings.api_keys": False,
            "settings.billing": False,
            "settings.danger": False,
            "public_status.view": True,
        },
    },
    RoleEnum.developer.value: {
        "label": "Developer",
        "allowed_routes": [
            "/dashboard",
            "/inbox",
            "/bugs",
            "/kanban",
            "/roadmap",
            "/maintenance",
            "/uptime",
            "/logs",
            "/infrastructure",
            "/ai-dashboard",
        ],
        "permissions": {
            "dashboard.view": True,
            "inbox.view": True,
            "bugs.view": True,
            "bugs.create": True,
            "bugs.update": True,
            "bugs.triage": False,
            "bugs.delete": False,
            "bugs.ai_fix": True,
            "kanban.view": True,
            "kanban.edit": True,
            "roadmap.view": True,
            "roadmap.edit": False,
            "roadmap.delete": False,
            "maintenance.view": True,
            "maintenance.edit": True,
            "maintenance.delete": False,
            "uptime.view": True,
            "uptime.manage": False,
            "logs.view": True,
            "logs.admin": False,
            "infrastructure.view": True,
            "infrastructure.admin": False,
            "ai_dashboard.view": True,
            "ai_dashboard.admin": False,
            "teams.view": False,
            "teams.invite": False,
            "teams.invite_admin": False,
            "teams.manage_roles": False,
            "teams.remove": False,
            "settings.view": False,
            "settings.manage": False,
            "settings.api_keys": False,
            "settings.billing": False,
            "settings.danger": False,
            "public_status.view": True,
        },
    },
    RoleEnum.tester.value: {
        "label": "Tester",
        "allowed_routes": [
            "/dashboard",
            "/inbox",
            "/bugs",
            "/kanban",
            "/uptime",
            "/logs",
        ],
        "permissions": {
            "dashboard.view": True,
            "inbox.view": True,
            "bugs.view": True,
            "bugs.create": True,
            "bugs.update": True,
            "bugs.triage": False,
            "bugs.delete": False,
            "bugs.ai_fix": False,
            "kanban.view": True,
            "kanban.edit": True,
            "roadmap.view": False,
            "roadmap.edit": False,
            "roadmap.delete": False,
            "maintenance.view": False,
            "maintenance.edit": False,
            "maintenance.delete": False,
            "uptime.view": True,
            "uptime.manage": False,
            "logs.view": True,
            "logs.admin": False,
            "infrastructure.view": False,
            "infrastructure.admin": False,
            "ai_dashboard.view": False,
            "ai_dashboard.admin": False,
            "teams.view": False,
            "teams.invite": False,
            "teams.invite_admin": False,
            "teams.manage_roles": False,
            "teams.remove": False,
            "settings.view": False,
            "settings.manage": False,
            "settings.api_keys": False,
            "settings.billing": False,
            "settings.danger": False,
            "public_status.view": True,
        },
    },
    RoleEnum.viewer.value: {
        "label": "Viewer",
        "allowed_routes": [
            "/dashboard",
            "/uptime",
            "/roadmap",
        ],
        "permissions": {
            "dashboard.view": True,
            "inbox.view": False,
            "bugs.view": False,
            "bugs.create": False,
            "bugs.update": False,
            "bugs.triage": False,
            "bugs.delete": False,
            "bugs.ai_fix": False,
            "kanban.view": False,
            "kanban.edit": False,
            "roadmap.view": True,
            "roadmap.edit": False,
            "roadmap.delete": False,
            "maintenance.view": False,
            "maintenance.edit": False,
            "maintenance.delete": False,
            "uptime.view": True,
            "uptime.manage": False,
            "logs.view": False,
            "logs.admin": False,
            "infrastructure.view": False,
            "infrastructure.admin": False,
            "ai_dashboard.view": False,
            "ai_dashboard.admin": False,
            "teams.view": False,
            "teams.invite": False,
            "teams.invite_admin": False,
            "teams.manage_roles": False,
            "teams.remove": False,
            "settings.view": False,
            "settings.manage": False,
            "settings.api_keys": False,
            "settings.billing": False,
            "settings.danger": False,
            "public_status.view": True,
        },
    },
}


def get_role_permissions(role: str | RoleEnum) -> dict:
    role_key = role.value if isinstance(role, RoleEnum) else str(role)
    config = ROLE_PERMISSIONS.get(role_key, ROLE_PERMISSIONS[RoleEnum.viewer.value])
    return {
        "role": role_key if role_key in ROLE_PERMISSIONS else RoleEnum.viewer.value,
        "label": config["label"],
        "allowed_routes": list(config["allowed_routes"]),
        "permissions": dict(config["permissions"]),
    }


def check_workspace_role(db: Session, user: User, workspace_id: str, allowed_roles: list[RoleEnum]):
    workspace = db.query(Workspace).filter(Workspace.id == workspace_id).first()
    if not workspace:
        raise HTTPException(status_code=404, detail="Workspace not found")
        
    if workspace.owner_id == user.id:
        return True # Owner is admin
        
    member = db.query(WorkspaceMember).filter(
        WorkspaceMember.workspace_id == workspace_id,
        WorkspaceMember.user_id == user.id
    ).first()
    
    if not member or member.role not in allowed_roles:
        raise HTTPException(status_code=403, detail="You do not have permission to perform this action in this workspace")
        
    return True


def check_app_role(db: Session, user: User, app_id: str, allowed_roles: list[RoleEnum]):
    app = db.query(App).filter(App.id == app_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="App not found")
        
    if app.owner_id == user.id:
        return True
        
    # Check workspace level first (inherits role)
    member = db.query(WorkspaceMember).filter(
        WorkspaceMember.workspace_id == app.workspace_id,
        WorkspaceMember.user_id == user.id
    ).first()
    
    if member and member.role in allowed_roles:
        return True
        
    # If app-level memberships exist, check there (optional logic)
    app_member = db.query(AppMember).filter(
        AppMember.app_id == app_id,
        AppMember.user_id == user.id
    ).first()
    
    if not app_member or app_member.role not in allowed_roles:
        raise HTTPException(status_code=403, detail="You do not have permission to perform this action for this app")
        
    return True


def _resolve_default_app_id(db: Session, user: User) -> Optional[str]:
    owned_app = db.query(App).filter(App.owner_id == user.id).first()
    if owned_app:
        return owned_app.id
    app_member = db.query(AppMember).filter(AppMember.user_id == user.id).first()
    if app_member:
        return app_member.app_id
    ws_member = db.query(WorkspaceMember).filter(WorkspaceMember.user_id == user.id).first()
    if ws_member:
        ws_app = db.query(App).filter(App.workspace_id == ws_member.workspace_id).first()
        if ws_app:
            return ws_app.id
    return None


def get_user_app_role(db: Session, user: User, app_id: Optional[str] = None) -> str:
    target_app_id = app_id or getattr(user, "current_app_id", None) or _resolve_default_app_id(db, user)
    if not target_app_id:
        # Check workspace-level role if user has no app yet
        owned_ws = db.query(Workspace).filter(Workspace.owner_id == user.id).first()
        if owned_ws:
            return RoleEnum.admin.value
        ws_member = db.query(WorkspaceMember).filter(WorkspaceMember.user_id == user.id).first()
        if ws_member and ws_member.role:
            return ws_member.role.value
        return RoleEnum.admin.value

    app = db.query(App).filter(App.id == target_app_id).first()
    if not app:
        return RoleEnum.admin.value
    if app.owner_id == user.id:
        return RoleEnum.admin.value

    if app.workspace_id:
        member = db.query(WorkspaceMember).filter(
            WorkspaceMember.workspace_id == app.workspace_id,
            WorkspaceMember.user_id == user.id
        ).first()
        if member and member.role:
            return member.role.value

    app_member = db.query(AppMember).filter(
        AppMember.app_id == target_app_id,
        AppMember.user_id == user.id
    ).first()
    if app_member and app_member.role:
        return app_member.role.value

    return RoleEnum.viewer.value


def require_app_role(allowed_roles: list[RoleEnum | str]):
    """FastAPI dependency enforcing that the user has one of allowed_roles on the active app."""
    normalized = [r.value if isinstance(r, RoleEnum) else str(r) for r in allowed_roles]

    def _dependency(
        request: Request,
        user: User = Depends(get_current_user),
        db: Session = Depends(get_db),
    ) -> str:
        app_id = request.cookies.get("current_app_id") or _resolve_default_app_id(db, user)
        if not app_id:
            raise HTTPException(status_code=400, detail="No app selected")
        role = get_user_app_role(db, user, app_id)
        if role not in normalized:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Insufficient permissions. Required role: {', '.join(normalized)}",
            )
        return role

    return _dependency

