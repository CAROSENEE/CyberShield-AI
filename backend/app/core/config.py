import logging
import secrets
from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

logger = logging.getLogger("cybershield")

BASE_DIR = Path(__file__).resolve().parents[3]  # CyberShield-AI/


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_env: str = "development"
    jwt_secret: str = ""
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60
    database_url: str = "sqlite:///./cybershield.db"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    admin_email: str = ""
    admin_username: str = "admin"
    admin_password: str = ""
    model_path: Path = Field(default=BASE_DIR / "models" / "phishing_rf.joblib")
    model_meta_path: Path = Field(default=BASE_DIR / "models" / "model_meta.json")

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    s = Settings()
    if not s.jwt_secret:
        s.jwt_secret = secrets.token_urlsafe(48)
        logger.warning(
            "JWT_SECRET is not set - generated a temporary one. "
            "Logins will be invalidated on restart. Set JWT_SECRET in backend/.env."
        )
    return s
