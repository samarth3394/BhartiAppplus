from fastapi import APIRouter, Request, Depends, HTTPException, status, Response
from fastapi.responses import HTMLResponse
from fastapi.templating import Jinja2Templates
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, Dict, Any
from models import App, AppMember, ActivityLog, User, RoleEnum
from dependencies import get_db, get_current_user

router = APIRouter(tags=["apps"])
templates = Jinja2Templates(directory="templates")

class AppCreateRequest(BaseModel):
    name: str
    url: Optional[str] = ""
    production_url: Optional[str] = None
    github_repo: Optional[str] = None
    prod_monitoring_enabled: Optional[bool] = False
    description: Optional[str] = ""
    workspace_id: Optional[str] = None

class AppUpdateRequest(BaseModel):
    name: Optional[str] = None
    url: Optional[str] = None
    production_url: Optional[str] = None
    github_repo: Optional[str] = None
    prod_monitoring_enabled: Optional[bool] = None
    description: Optional[str] = None
    is_active: Optional[bool] = None
    settings: Optional[Dict[str, Any]] = None


def _app_with_environments(app_obj: App) -> Dict[str, Any]:
    data = app_obj.to_dict()
    data["environments"] = {
        "development": {
            "name": "development",
            "api_key": app_obj.dev_api_key or app_obj.client_key,
            "url": app_obj.url or "",
            "monitoring_enabled": True,
        },
        "production": {
            "name": "production",
            "api_key": app_obj.prod_api_key or app_obj.client_key,
            "url": app_obj.production_url or app_obj.url or "",
            "monitoring_enabled": bool(app_obj.prod_monitoring_enabled),
        },
    }
    return data

@router.get("/apps", response_class=HTMLResponse)
async def apps_page(request: Request, user: User = Depends(get_current_user)):
    return templates.TemplateResponse(request=request, name="apps.html")

@router.get("/api/apps")
async def list_apps(request: Request, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    current_workspace_id = request.cookies.get('current_workspace_id')
    all_apps = {}

    if not current_workspace_id:
        # Auto-select the user's first workspace if they have no personal (workspace_id=None) apps
        personal_count = db.query(App).filter(App.owner_id == user.id, App.workspace_id == None).count()
        if personal_count == 0:
            from models import Workspace, WorkspaceMember
            first_ws = db.query(Workspace).filter(Workspace.owner_id == user.id).first()
            if not first_ws:
                wm = db.query(WorkspaceMember).filter(WorkspaceMember.user_id == user.id).first()
                if wm:
                    first_ws = db.query(Workspace).filter(Workspace.id == wm.workspace_id).first()
            if first_ws:
                current_workspace_id = first_ws.id

    if current_workspace_id:
        from models import Workspace, WorkspaceMember
        workspace = db.query(Workspace).filter(Workspace.id == current_workspace_id).first()
        is_owner = (workspace and workspace.owner_id == user.id)
        wm = db.query(WorkspaceMember).filter(WorkspaceMember.workspace_id == current_workspace_id, WorkspaceMember.user_id == user.id).first()
        
        if is_owner or wm:
            role = 'admin' if is_owner else (wm.role.value if wm else 'viewer')
            w_apps = db.query(App).filter(App.workspace_id == current_workspace_id).all()
            for a in w_apps:
                all_apps[a.id] = {**_app_with_environments(a), 'is_owner': is_owner, 'role': role}
    else:
        owned = db.query(App).filter(App.owner_id == user.id, App.workspace_id == None).all()
        member_apps = db.query(App).join(AppMember).filter(AppMember.user_id == user.id, App.workspace_id == None).all()
        
        for a in owned:
            all_apps[a.id] = {**_app_with_environments(a), 'is_owner': True, 'role': 'admin'}
        for a in member_apps:
            if a.id not in all_apps:
                member = db.query(AppMember).filter(AppMember.app_id == a.id, AppMember.user_id == user.id).first()
                all_apps[a.id] = {
                    **_app_with_environments(a),
                    'is_owner': False,
                    'role': member.role.value if member else 'viewer',
                }

    current_app_id = request.cookies.get('current_app_id')
    return {
        'apps': list(all_apps.values()),
        'current_app_id': current_app_id,
        'current_workspace_id': current_workspace_id
    }

@router.post("/api/apps", status_code=status.HTTP_201_CREATED)
async def create_app(data: AppCreateRequest, request: Request, response: Response, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    from dependencies import check_workspace_role
    name = data.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="App name is required")

    # If the frontend sent an empty string or didn't send a workspace, fallback to current workspace
    workspace_id = data.workspace_id if data.workspace_id else request.cookies.get('current_workspace_id')
    if not workspace_id or workspace_id == "personal":
        workspace_id = None
    else:
        check_workspace_role(db, user, workspace_id, [RoleEnum.admin, RoleEnum.project_manager])

    # Enforce SaaS plan max_apps quota
    from services.billing_service import PLANS
    if workspace_id:
        existing_apps = db.query(App).filter(App.workspace_id == workspace_id).all()
    else:
        existing_apps = db.query(App).filter(App.owner_id == user.id, App.workspace_id.is_(None)).all()

    max_allowed = PLANS["free"]["max_apps"]
    for existing in existing_apps:
        s = existing.settings if isinstance(existing.settings, dict) else {}
        pid = str(s.get("billing_plan") or "free").strip().lower()
        if pid in PLANS:
            max_allowed = max(max_allowed, int(PLANS[pid]["max_apps"]))

    if len(existing_apps) >= max_allowed:
        raise HTTPException(
            status_code=402,
            detail=f"App limit reached ({len(existing_apps)}/{max_allowed}) for your current plan. Upgrade in Settings to add more apps.",
        )

    new_app = App(
        name=name,
        url=data.url.strip() if data.url else "",
        production_url=data.production_url.strip() if data.production_url else None,
        github_repo=data.github_repo.strip() if data.github_repo else None,
        prod_monitoring_enabled=bool(data.prod_monitoring_enabled),
        description=data.description.strip() if data.description else "",
        owner_id=user.id,
        workspace_id=workspace_id,
    )
    db.add(new_app)
    db.flush()  # Populate new_app.id

    log = ActivityLog(
        app_id=new_app.id,
        user_id=user.id,
        action=f'Created app: {name}',
        entity_type='app',
        entity_id=new_app.id,
    )
    db.add(log)
    db.commit()

    # Auto-switch to new app
    response.set_cookie(key="current_app_id", value=str(new_app.id), httponly=True, max_age=60*60*24*30, path="/")

    return {'message': 'App created', 'app': _app_with_environments(new_app)}

@router.put("/api/apps/{app_id}")
async def update_app(app_id: str, data: AppUpdateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    from dependencies import check_app_role
    app_obj = db.query(App).filter(App.id == app_id).first()
    if not app_obj:
        raise HTTPException(status_code=404, detail="App not found")

    check_app_role(db, user, app_id, [RoleEnum.admin])

    if data.name is not None:
        app_obj.name = data.name.strip()
    if data.url is not None:
        app_obj.url = data.url.strip()
    if data.production_url is not None:
        app_obj.production_url = data.production_url.strip() or None
    if data.github_repo is not None:
        app_obj.github_repo = data.github_repo.strip() or None
    if data.prod_monitoring_enabled is not None:
        app_obj.prod_monitoring_enabled = bool(data.prod_monitoring_enabled)
    if data.description is not None:
        app_obj.description = data.description.strip()
    if data.is_active is not None:
        app_obj.is_active = data.is_active
    if data.settings is not None:
        current_settings = app_obj.settings or {}
        current_settings.update(data.settings)
        app_obj.settings = current_settings
        from sqlalchemy.orm.attributes import flag_modified
        flag_modified(app_obj, 'settings')

    log = ActivityLog(
        app_id=app_id,
        user_id=user.id,
        action=f'Updated app settings: {app_obj.name}',
        entity_type='app',
        entity_id=app_id,
    )
    db.add(log)
    db.commit()

    return {'message': 'App updated', 'app': _app_with_environments(app_obj)}


@router.get("/api/apps/{app_id}")
async def get_app(app_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    from dependencies import check_app_role
    app_obj = db.query(App).filter(App.id == app_id).first()
    if not app_obj:
        raise HTTPException(status_code=404, detail="App not found")
    check_app_role(db, user, app_id, [RoleEnum.admin, RoleEnum.project_manager, RoleEnum.developer, RoleEnum.tester, RoleEnum.viewer])
    return {'app': _app_with_environments(app_obj)}


@router.get("/api/apps/{app_id}/sdk-snippet")
async def get_sdk_snippet(
    app_id: str,
    request: Request,
    environment: str = "development",
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    from dependencies import check_app_role
    app_obj = db.query(App).filter(App.id == app_id).first()
    if not app_obj:
        raise HTTPException(status_code=404, detail="App not found")
    check_app_role(db, user, app_id, [RoleEnum.admin, RoleEnum.project_manager, RoleEnum.developer, RoleEnum.tester, RoleEnum.viewer])

    env = environment.lower() if environment and environment.lower() in ("development", "production") else "development"
    api_key = (
        (app_obj.dev_api_key or app_obj.client_key)
        if env == "development"
        else (app_obj.prod_api_key or app_obj.client_key)
    )
    base_url = str(request.base_url).rstrip("/")

    middleware_js = f"""// Nexvora {env.title()} Error & Telemetry Middleware
window.addEventListener("error", (event) => {{
  fetch("{base_url}/api/ingest/error", {{
    method: "POST",
    headers: {{
      "Content-Type": "application/json",
      "X-Nexvora-Key": "{api_key}"
    }},
    body: JSON.stringify({{
      message: event.message || "Unhandled Error",
      url: window.location.href,
      line: String(event.lineno || ""),
      column: String(event.colno || ""),
      stack: event.error?.stack || "",
      environment: "{env}"
    }})
  }}).catch(() => {{}});
}});"""

    otlp_env = f"""OTEL_EXPORTER_OTLP_ENDPOINT={base_url}
OTEL_EXPORTER_OTLP_HEADERS=X-Nexvora-Key={api_key}
OTEL_RESOURCE_ATTRIBUTES=service.name={app_obj.name.lower().replace(' ', '-')},deployment.environment={env}"""

    nexvora_agent_py = f"""# nexvora_agent.py — Lightweight {env.title()} System & Heartbeat Agent
import time
import psutil
import requests

API_URL = "{base_url}/api/ingest/metrics"
HEADERS = {{
    "Content-Type": "application/json",
    "X-Nexvora-Key": "{api_key}",
}}

while True:
    payload = {{
        "cpu_percent": psutil.cpu_percent(interval=1),
        "ram_percent": psutil.virtual_memory().percent,
        "disk_percent": psutil.disk_usage("/").percent,
        "environment": "{env}",
    }}
    try:
        requests.post(API_URL, json=payload, headers=HEADERS, timeout=5)
    except Exception as exc:
        print("Nexvora agent error:", exc)
    time.sleep(15)"""

    curl_test = (
        f'curl -X POST "{base_url}/api/ingest/error" '
        f'-H "Content-Type: application/json" '
        f'-H "X-Nexvora-Key: {api_key}" '
        f'-d \'{{"message": "Test {env} error", "environment": "{env}", "severity": "medium"}}\''
    )

    return {
        "app_id": app_obj.id,
        "app_name": app_obj.name,
        "environment": env,
        "api_key": api_key,
        "ingest_base_url": base_url,
        "snippets": {
            "middleware_js": middleware_js,
            "otlp_env": otlp_env,
            "nexvora_agent_py": nexvora_agent_py,
            "curl_test": curl_test,
        },
    }

@router.delete("/api/apps/{app_id}")
async def delete_app(app_id: str, request: Request, response: Response, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    from dependencies import check_app_role
    app_obj = db.query(App).filter(App.id == app_id).first()
    if not app_obj:
        raise HTTPException(status_code=404, detail="App not found")

    check_app_role(db, user, app_id, [RoleEnum.admin])

    app_name = app_obj.name
    db.delete(app_obj)
    db.commit()

    if request.cookies.get('current_app_id') == app_id:
        response.delete_cookie("current_app_id")

    return {'message': f'App "{app_name}" deleted'}

@router.post("/api/apps/switch/{app_id}")
async def switch_app(app_id: str, response: Response, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    app_obj = db.query(App).filter(App.id == app_id).first()
    if not app_obj:
        raise HTTPException(status_code=404, detail="App not found")

    # verify membership
    if app_obj.owner_id != user.id:
        member = db.query(AppMember).filter(AppMember.app_id == app_id, AppMember.user_id == user.id).first()
        if not member:
            raise HTTPException(status_code=403, detail="You do not have access to this app")

    response.set_cookie(key="current_app_id", value=app_id, httponly=True, max_age=60*60*24*30, path="/")
    return {"message": f"Switched to app {app_obj.name}"}
