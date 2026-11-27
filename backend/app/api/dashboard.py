from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.models import User
from app.schemas.schemas import ScanSummary
from app.services.stats import scan_stats

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/summary")
def summary(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    s = scan_stats(db, user.id)
    s["recent"] = [ScanSummary.model_validate(r) for r in s["recent"]]
    return s
