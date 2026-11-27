"""PDF report generation (ReportLab)."""
import re
from io import BytesIO
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from app.models.models import Scan
from app.services.scanner import RECOMMENDATIONS

COLORS = {"Legitimate": "#16a34a", "Suspicious": "#d97706", "Phishing": "#dc2626"}


def _clean(s: str) -> str:
    return escape(re.sub(r"[\x00-\x08\x0b-\x1f\x7f]", "", s))


def build_report(scan: Scan) -> bytes:
    buf = BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, leftMargin=18 * mm, rightMargin=18 * mm, topMargin=16 * mm, bottomMargin=16 * mm,
                            title=f"CyberShield AI Report #{scan.id}")
    ss = getSampleStyleSheet()
    h1 = ParagraphStyle("h1", parent=ss["Title"], textColor=colors.HexColor("#0b3d2e"), alignment=0)
    h2 = ParagraphStyle("h2", parent=ss["Heading2"], textColor=colors.HexColor("#0b3d2e"), spaceBefore=12)
    body = ParagraphStyle("b", parent=ss["BodyText"], leading=14)
    small = ParagraphStyle("s", parent=body, fontSize=8, textColor=colors.grey)
    mono = ParagraphStyle("m", parent=body, fontName="Courier", fontSize=9, wordWrap="CJK")
    col = colors.HexColor(COLORS.get(scan.classification, "#444444"))

    story = [Paragraph("CyberShield AI - URL Security Report", h1),
             Paragraph(f"Report for scan #{scan.id}", body), Spacer(1, 6)]
    story += [Paragraph("Submitted URL", h2), Paragraph(_clean(scan.url), mono),
              Paragraph("The URL was analysed as text only and was never visited.", small)]

    summary = Table([
        ["Scan date (UTC)", scan.created_at.strftime("%Y-%m-%d %H:%M:%S")],
        ["Risk score", f"{scan.risk_score} / 100"],
        ["Classification", scan.classification],
        ["Detection method", "Random Forest model" if scan.detection_mode == "ml" else "Rule-based heuristic (no trained model)"],
        ["Model confidence", f"{scan.confidence * 100:.0f}% (uncalibrated)" if scan.confidence is not None else "Not available"],
    ], colWidths=[45 * mm, 120 * mm])
    summary.setStyle(TableStyle([
        ("GRID", (0, 0), (-1, -1), 0.4, colors.lightgrey), ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#f0f4f2")),
        ("TEXTCOLOR", (1, 2), (1, 2), col), ("FONTNAME", (1, 2), (1, 2), "Helvetica-Bold"),
        ("PADDING", (0, 0), (-1, -1), 5)]))
    story += [Paragraph("Result", h2), summary, Paragraph("Detection explanation", h2)]
    for r in scan.reasons:
        story.append(Paragraph(f"&bull; [{_clean(r['severity']).upper()}] {_clean(r['message'])}", body))

    story.append(Paragraph("Extracted features", h2))
    rows = [[k.replace("_", " "), str(v)] for k, v in scan.features.items()]
    half = (len(rows) + 1) // 2
    grid = [rows[i] + (rows[i + half] if i + half < len(rows) else ["", ""]) for i in range(half)]
    t = Table(grid, colWidths=[48 * mm, 30 * mm, 48 * mm, 30 * mm])
    t.setStyle(TableStyle([("GRID", (0, 0), (-1, -1), 0.3, colors.lightgrey), ("FONTSIZE", (0, 0), (-1, -1), 8), ("PADDING", (0, 0), (-1, -1), 3)]))
    story += [t, Paragraph("Security recommendations", h2)]
    for r in RECOMMENDATIONS.get(scan.classification, []):
        story.append(Paragraph(f"&bull; {_clean(r)}", body))
    story += [Spacer(1, 14), Paragraph(
        "Disclaimer: automated URL analysis can produce false positives and false negatives. A 'Legitimate' result does not prove "
        "a site is safe, and a 'Phishing' result does not prove it is malicious. Use this report as one signal among several.", small)]
    doc.build(story)
    return buf.getvalue()
