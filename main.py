from fastapi import FastAPI, Request, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from fastapi.responses import JSONResponse, RedirectResponse
from fastapi.middleware.cors import CORSMiddleware
from config import Config
from dependencies import get_current_user_optional, get_db
from fastapi import Depends
from sqlalchemy.orm import Session

from routes.auth import router as auth_router
from routes.apps import router as apps_router
from routes.dashboard import router as dashboard_router
from routes.uptime import router as uptime_router
from routes.bugs import router as bugs_router
from routes.chat import router as chat_router
from routes.maintenance import router as maintenance_router
from routes.teams import router as teams_router
from routes.roadmap import router as roadmap_router
from routes.ai_dashboard import router as ai_dashboard_router
from routes.api_ingest import router as api_ingest_router
from routes.server import router as server_router
from routes.settings import router as settings_router
from routes.ai_logs import router as ai_logs_router
from routes.github import router as github_router
from routes.security import router as security_router
from routes.workspaces import router as workspaces_router
from routes.kanban import router as kanban_router
from routes.logs import router as logs_router
from routes.public import router as public_router
from routes.notifications import router as notifications_router

app = FastAPI(title="Nexvora", description="All-in-one intelligent app maintenance and monitoring platform.")

import os

# CORS
allowed_origins = ["http://localhost:3000", "http://127.0.0.1:3000"]
for env_key in ("VERCEL_URL", "VERCEL_PROJECT_PRODUCTION_URL", "FRONTEND_URL"):
    val = os.getenv(env_key)
    if val:
        origin = val if val.startswith("http") else f"https://{val}"
        if origin not in allowed_origins:
            allowed_origins.append(origin)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API Routes only, Static files and Templates removed for SPA migration


# Register Routers
app.include_router(auth_router)
app.include_router(apps_router)
app.include_router(dashboard_router)
app.include_router(uptime_router)
app.include_router(bugs_router)
app.include_router(chat_router)
app.include_router(maintenance_router)
app.include_router(teams_router)
app.include_router(roadmap_router)
app.include_router(ai_dashboard_router)
app.include_router(api_ingest_router)
app.include_router(server_router)
app.include_router(settings_router)
app.include_router(ai_logs_router)
app.include_router(github_router)
app.include_router(security_router)
app.include_router(workspaces_router)
app.include_router(kanban_router)
app.include_router(logs_router)
app.include_router(public_router)
app.include_router(notifications_router)
 
@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    # If the user is unauthenticated (401) and trying to access an HTML page (not an API), redirect to login
    if exc.status_code == 401 and not request.url.path.startswith("/api/"):
        return RedirectResponse(url="/auth/login", status_code=303)
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})

@app.on_event("startup")
async def startup_event():
    import os
    from config import Config
    from database import db_session
    from services.scheduler import init_scheduler
    
    # Initialize DB (if needed)
    from models import init_db
    print("Running init_db...")
    init_db(Config.SQLALCHEMY_DATABASE_URI)
    print("Finished init_db")
    
    # In FastAPI with uvicorn workers, you may want to ensure scheduler only runs once.
    # For now, start it directly.
    def get_db_session_fn():
        return db_session()
        
    print("Initializing scheduler...")
    init_scheduler(get_db_session_fn, check_interval_minutes=Config.UPTIME_CHECK_INTERVAL_MINUTES)
    print("FastAPI application started. Scheduler initialized.")

@app.get("/")
async def root():
    return JSONResponse(content={"message": "Nexvora API is running"})


@app.get("/api/cron/uptime")
async def cron_uptime_checks(request: Request):
    """Trigger uptime checks on-demand (for Vercel Cron or external schedulers)."""
    import os
    from database import db_session
    from services.uptime_service import run_all_uptime_checks

    cron_secret = os.getenv("CRON_SECRET")
    if cron_secret:
        auth_header = request.headers.get("authorization", "")
        if auth_header != f"Bearer {cron_secret}":
            return JSONResponse(status_code=401, content={"detail": "Unauthorized cron request"})

    run_all_uptime_checks(db_session)
    return JSONResponse(content={"status": "ok", "message": "Uptime checks executed"})


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=5000)
