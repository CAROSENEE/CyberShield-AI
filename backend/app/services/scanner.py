"""URL risk analysis: Random Forest model when available, otherwise a labelled heuristic fallback.

The URL is analysed as a string only - it is never visited or resolved.
"""
import json
import logging
from functools import lru_cache

import joblib
import pandas as pd

from app.core.config import get_settings
from app.ml.features import FEATURE_NAMES, extract_features, features_vector, parse_url

logger = logging.getLogger("cybershield")

LEGIT_MAX, SUSPICIOUS_MAX = 29, 59  # risk 0-29 legitimate, 30-59 suspicious, 60+ phishing

RECOMMENDATIONS = {
    "Legitimate": [
        "No strong phishing indicators were found in the URL text, but this is not a guarantee of safety.",
        "Check that the domain spelling exactly matches the organisation you expect.",
        "Prefer typing known addresses or using bookmarks for banking and account pages.",
    ],
    "Suspicious": [
        "Do not enter passwords, payment details or personal data until you verify the site another way.",
        "Open the organisation's website by typing its address yourself instead of using this link.",
        "Verify the sender through a separate channel if the link arrived by email, SMS or chat.",
        "Consider reporting the link to your IT/security team.",
    ],
    "Phishing": [
        "Do not open this link or enter any information on it.",
        "If you already visited it, change the passwords of any accounts you used and enable 2FA.",
        "Report the message and URL to your IT/security team or the impersonated organisation.",
        "Delete the message that contained the link.",
    ],
}


def classify(score: int) -> str:
    if score <= LEGIT_MAX:
        return "Legitimate"
    return "Suspicious" if score <= SUSPICIOUS_MAX else "Phishing"


def heuristic_analysis(f: dict) -> tuple[int, list[dict]]:
    """Transparent rule-based scoring. Returns (score 0-100, reasons)."""
    score, reasons = 0, []

    def add(points: int, severity: str, msg: str):
        nonlocal score
        score += points
        reasons.append({"severity": severity, "message": msg})

    if f["has_ip_host"]:
        add(35, "high", "Uses a raw IP address instead of a domain name.")
    if f["brand_impersonation"]:
        add(35, "high", "Contains a well-known brand name but the registered domain does not belong to that brand.")
    if f["has_at_symbol"]:
        add(20, "high", "Contains '@', which can hide the real destination of the link.")
    if f["has_punycode"]:
        add(15, "high", "Uses punycode (xn--), which can disguise look-alike characters.")
    if f["suspicious_tld"]:
        add(15, "medium", "Uses a top-level domain frequently abused in phishing campaigns.")
    k = f["num_suspicious_keywords"]
    if k >= 3:
        add(18, "medium", f"Contains {k} sensitive keywords (e.g. login, verify, secure).")
    elif k == 2:
        add(12, "medium", "Contains 2 sensitive keywords (e.g. login, verify, secure).")
    elif k == 1:
        add(6, "low", "Contains a sensitive keyword (e.g. login, verify, secure).")
    if f["is_shortener"]:
        add(12, "medium", "Uses a URL shortener, which hides the final destination.")
    if f["num_subdomains"] >= 4:
        add(12, "medium", "Has an unusually large number of subdomains.")
    elif f["num_subdomains"] == 3:
        add(6, "low", "Has several subdomain levels.")
    if f["hostname_hyphens"] >= 3:
        add(10, "medium", "Hostname contains many hyphens.")
    if f["hostname_digit_ratio"] > 0.3 and not f["has_ip_host"]:
        add(10, "medium", "Hostname contains a high proportion of digits.")
    if f["domain_entropy"] > 3.8 and f["hostname_length"] >= 12:
        add(10, "medium", "Domain name looks randomly generated (high character entropy).")
    if f["has_port"]:
        add(10, "medium", "Uses a non-standard port.")
    if f["num_encoded_chars"] >= 3:
        add(6, "low", "Contains many percent-encoded characters.")
    if f["has_double_slash_in_path"]:
        add(6, "low", "Contains '//' inside the path (possible redirect trick).")
    if f["url_length"] > 75:
        add(8, "low", "URL is unusually long.")
    if not f["uses_https"]:
        add(8, "low", "Does not use HTTPS.")
    return min(score, 100), reasons


@lru_cache
def _load_model():
    s = get_settings()
    if not s.model_path.exists():
        return None, None
    try:
        model = joblib.load(s.model_path)
        meta = json.loads(s.model_meta_path.read_text()) if s.model_meta_path.exists() else {}
        if meta.get("features") and meta["features"] != FEATURE_NAMES:
            logger.error("Model feature list does not match code - retrain the model. Using heuristics.")
            return None, None
        return model, meta
    except Exception:  # corrupted / incompatible file
        logger.exception("Failed to load model; falling back to heuristics.")
        return None, None


def reload_model():
    _load_model.cache_clear()


def model_status() -> dict:
    model, meta = _load_model()
    if model is None:
        return {
            "mode": "heuristic",
            "message": "No trained model found. Results come from a rule-based heuristic, not machine learning.",
        }
    return {"mode": "ml", "message": "Random Forest model loaded.", "trained_at": meta.get("trained_at"),
            "n_samples": meta.get("n_samples"), "metrics_on_holdout": meta.get("metrics_on_holdout")}


def analyze_url(url: str) -> dict:
    features = extract_features(url)
    h_score, reasons = heuristic_analysis(features)
    model, _ = _load_model()
    if model is not None:
        proba = float(model.predict_proba(pd.DataFrame([features_vector(features)], columns=FEATURE_NAMES))[0][list(model.classes_).index(1)])
        score, mode = round(proba * 100), "ml"
        confidence = round(max(proba, 1 - proba), 4)  # uncalibrated model probability
    else:
        score, mode, confidence = h_score, "heuristic", None
    if not reasons:
        reasons = [{"severity": "info", "message": "No suspicious patterns were detected in the URL text."}]
    _, p = parse_url(url)
    return {
        "hostname": (p.hostname or "")[:255],
        "risk_score": int(score),
        "classification": classify(int(score)),
        "confidence": confidence,
        "detection_mode": mode,
        "features": features,
        "reasons": reasons,
        "heuristic_score": h_score,
    }
