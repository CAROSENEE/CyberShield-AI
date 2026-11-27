from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import log_activity, require_admin
from app.core.database import get_db
from app.models.models import ActivityLog, Scan, User
from app.schemas.schemas import ActivityOut, AdminUserOut, ScanSummary
from app.services.stats import scan_stats

router = APIRouter(prefix="/api/admin", tags=["admin"])


@router.get("/stats")
def platform_stats(_: User = Depends(require_admin), db: Session = Depends(get_db)):
    s = scan_stats(db, None)
    s["recent"] = [ScanSummary.model_validate(r) for r in s["recent"]]
    s["total_users"] = db.scalar(select(func.count()).select_from(User)) or 0
    s["active_users"] = db.scalar(select(func.count()).select_from(User).where(User.is_active.is_(True))) or 0
    return s


@router.get("/users", response_model=list[AdminUserOut])
def list_users(_: User = Depends(require_admin), db: Session = Depends(get_db)):
    counts = dict(db.execute(select(Scan.user_id, func.count()).group_by(Scan.user_id)).all())
    users = db.scalars(select(User).order_by(User.created_at.desc())).all()
    return [AdminUserOut.model_validate(u).model_copy(update={"scan_count": counts.get(u.id, 0)}) for u in users]


@router.patch("/users/{user_id}/active", response_model=AdminUserOut)
def set_active(user_id: int, active: bool, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(404, "User not found.")
    if user.id == admin.id:
        raise HTTPException(400, "You cannot deactivate your own account.")
    user.is_active = active
    db.commit()
    log_activity(db, admin, "user_status", f"{'Activated' if active else 'Deactivated'} {user.username}")
    return AdminUserOut.model_validate(user)


@router.get("/activity", response_model=list[ActivityOut])
def activity(limit: int = 30, _: User = Depends(require_admin), db: Session = Depends(get_db)):
    limit = max(1, min(limit, 100))
    return db.scalars(select(ActivityLog).order_by(ActivityLog.created_at.desc(), ActivityLog.id.desc()).limit(limit)).all()
