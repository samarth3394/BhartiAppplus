import os
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = os.path.abspath(os.path.dirname(__file__))


class Config:
    SECRET_KEY = os.getenv('SECRET_KEY', 'nexvora-ai-secret-key-change-in-production')
    db_url = os.getenv('DATABASE_URL')
    if db_url:
        db_url = db_url.strip()
        if db_url.startswith("postgres://"):
            db_url = db_url.replace("postgres://", "postgresql://", 1)
        if (
            db_url.startswith("postgresql://")
            and "sslmode=" not in db_url
            and "localhost" not in db_url
            and "127.0.0.1" not in db_url
        ):
            separator = "&" if "?" in db_url else "?"
            db_url = f"{db_url}{separator}sslmode=require"

    sqlite_path = "/tmp/nexvora.db" if os.getenv("VERCEL") else os.path.join(BASE_DIR, "instance", "nexvora.db")
    SQLALCHEMY_DATABASE_URI = db_url or f"sqlite:///{sqlite_path}"
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = (
        {"pool_pre_ping": True, "pool_recycle": 300, "pool_size": 5, "max_overflow": 10}
        if SQLALCHEMY_DATABASE_URI.startswith("postgresql")
        else {"pool_pre_ping": True}
    )

    # Supabase Storage
    SUPABASE_URL = os.getenv('SUPABASE_URL')
    SUPABASE_KEY = os.getenv('SUPABASE_KEY')

    # File uploads
    UPLOAD_FOLDER = os.path.join(BASE_DIR, 'static', 'uploads')
    MAX_CONTENT_LENGTH = 10 * 1024 * 1024  # 10MB max

    # Mail settings
    MAIL_SERVER = os.getenv('MAIL_SERVER', 'smtp.gmail.com')
    MAIL_PORT = int(os.getenv('MAIL_PORT', 587))
    MAIL_USE_TLS = True
    MAIL_USERNAME = os.getenv('MAIL_USERNAME', '')
    MAIL_PASSWORD = os.getenv('MAIL_PASSWORD', '')
    MAIL_DEFAULT_SENDER = os.getenv('MAIL_DEFAULT_SENDER', 'noreply@nexvora.ai')

    # Uptime monitor settings
    UPTIME_CHECK_INTERVAL_MINUTES = 5
    UPTIME_CHECK_TIMEOUT_SECONDS = 10
    SSL_EXPIRY_WARNING_DAYS = 30

    # Invite settings
    INVITE_EXPIRY_DAYS = 7
