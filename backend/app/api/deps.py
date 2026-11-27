from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import decode_access_token
from app.models.models import ActivityLog, User

bearer = HTTPBearer(auto_error=False)


def get_current_user(creds: HTTPAuthorizationCredentials | None = Depends(bearer), db: Session = Depends(get_db)) -> User:
    err = HTTPException(status.HTTP_401_UNAUTHORIZED, "Not authenticated.", headers={"WWW-Authenticate": "Bearer"})
    if not creds:
        raise err
    sub = decode_access_token(creds.credentials)
    if not sub or not sub.isdigit():
        raise err
    user = db.get(User, int(sub))
    if not user or not user.is_active:
        raise err
    return user


def require_admin(user: User = Depends(get_current_user)) -> User:
    if not user.is_admin:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Administrator access required.")
    return user


def log_activity(db: Session, user: User | None, action: str, detail: str = ""):
    db.add(ActivityLog(user_id=user.id if user else None, username=user.username if user else "", action=action, detail=detail[:500]))
    db.commit()
