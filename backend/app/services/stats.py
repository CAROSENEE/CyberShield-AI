from collections import Counter
from datetime import timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.models import Scan, utcnow

CLASSES = ["Legitimate", "Suspicious", "Phishing"]


def scan_stats(db: Session, user_id: int | None = None, days: int = 14) -> dict:
    base = select(Scan)
    if user_id is not None:
        base = base.where(Scan.user_id == user_id)
    sub = base.subquery()

    by_class = {c: 0 for c in CLASSES}
    for cls, n in db.execute(select(sub.c.classification, func.count()).group_by(sub.c.classification)):
        by_class[cls] = n
    total = sum(by_class.values())
    avg = db.scalar(select(func.avg(sub.c.risk_score))) or 0

    since = utcnow().replace(hour=0, minute=0, second=0, microsecond=0) - timedelta(days=days - 1)
    rows = db.execute(select(sub.c.created_at, sub.c.classification, sub.c.risk_score).where(sub.c.created_at >= since)).all()
    daily = {(since + timedelta(days=i)).date().isoformat(): {"date": (since + timedelta(days=i)).date().isoformat(),
             **{c: 0 for c in CLASSES}} for i in range(days)}
    for created, cls, _ in rows:
        daily[created.date().isoformat()][cls] += 1

    buckets = [{"range": f"{i}-{i + 19}", "count": 0} for i in range(0, 100, 20)]
    for (score,) in db.execute(select(sub.c.risk_score)):
        buckets[min(score // 20, 4)]["count"] += 1

    recent = db.scalars(base.order_by(Scan.created_at.desc(), Scan.id.desc()).limit(8)).all()
    reason_counter: Counter = Counter()
    for (reasons,) in db.execute(select(sub.c.reasons).order_by(sub.c.created_at.desc()).limit(1000)):
        for r in reasons:
            if r["severity"] != "info":
                reason_counter[r["message"]] += 1
    return {
        "total": total, "by_class": by_class, "avg_risk": round(float(avg), 1),
        "daily": list(daily.values()), "risk_buckets": buckets, "recent": recent,
        "top_reasons": [{"message": m, "count": c} for m, c in reason_counter.most_common(6)],
    }
