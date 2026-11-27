from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy import delete, func, or_, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, log_activity
from app.core.database import get_db
from app.core.rate_limit import rate_limit
from app.models.models import Scan, User
from app.schemas.schemas import ScanIn, ScanListOut, ScanOut
from app.services.report import build_report
from app.services.scanner import RECOMMENDATIONS, analyze_url, model_status
from app.utils.validators import InvalidURL, validate_url

router = APIRouter(prefix="/api/scans", tags=["scans"])


def _out(scan: Scan) -> ScanOut:
    out = ScanOut.model_validate(scan)
    out.recommendations = RECOMMENDATIONS.get(scan.classification, [])
    return out


def _own(db: Session, user: User, scan_id: int) -> Scan:
    scan = db.scalar(select(Scan).where(Scan.id == scan_id, Scan.user_id == user.id))
    if not scan:
        raise HTTPException(404, "Scan not found.")
    return scan


@router.get("/engine")
def engine_status(_: User = Depends(get_current_user)):
    return model_status()


@router.post("", response_model=ScanOut, status_code=201, dependencies=[Depends(rate_limit("scan", 60, 60))])
def create_scan(data: ScanIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    try:
        url = validate_url(data.url)
    except InvalidURL as e:
        raise HTTPException(422, str(e))
    result = analyze_url(url)
    scan = Scan(
        user_id=user.id, url=url, hostname=result["hostname"], risk_score=result["risk_score"],
        classification=result["classification"], confidence=result["confidence"],
        detection_mode=result["detection_mode"], features=result["features"], reasons=result["reasons"])
    db.add(scan)
    db.commit()
    db.refresh(scan)
    log_activity(db, user, "scan", f"{scan.classification} ({scan.risk_score}) - {scan.hostname}")
    return _out(scan)


@router.get("", response_model=ScanListOut)
def list_scans(
    search: str | None = Query(None, max_length=200),
    classification: str | None = Query(None, pattern="^(Legitimate|Suspicious|Phishing)$"),
    skip: int = Query(0, ge=0), limit: int = Query(20, ge=1, le=100),
    user: User = Depends(get_current_user), db: Session = Depends(get_db),
):
    q = select(Scan).where(Scan.user_id == user.id)
    if search:
        like = f"%{search.replace('%', '').replace('_', '')}%"
        q = q.where(or_(Scan.url.ilike(like), Scan.hostname.ilike(like)))
    if classification:
        q = q.where(Scan.classification == classification)
    total = db.scalar(select(func.count()).select_from(q.subquery())) or 0
    items = db.scalars(q.order_by(Scan.created_at.desc(), Scan.id.desc()).offset(skip).limit(limit)).all()
    return {"items": items, "total": total}


@router.get("/{scan_id}", response_model=ScanOut)
def get_scan(scan_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _out(_own(db, user, scan_id))


@router.delete("/{scan_id}", status_code=204)
def delete_scan(scan_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.delete(_own(db, user, scan_id))
    db.commit()
    log_activity(db, user, "delete_scan", f"Deleted scan #{scan_id}")
    return Response(status_code=204)


@router.delete("", status_code=204)
def clear_history(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.execute(delete(Scan).where(Scan.user_id == user.id))
    db.commit()
    log_activity(db, user, "clear_history", "Cleared scan history")
    return Response(status_code=204)


@router.get("/{scan_id}/report")
def download_report(scan_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    scan = _own(db, user, scan_id)
    return Response(build_report(scan), media_type="application/pdf",
                    headers={"Content-Disposition": f'attachment; filename="cybershield-report-{scan.id}.pdf"'})
