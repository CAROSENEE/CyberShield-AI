"""URL string feature extraction.

SECURITY: this module only parses strings. It never opens, resolves or requests the URL.
"""
import ipaddress
import math
import re
from urllib.parse import urlparse

SUSPICIOUS_KEYWORDS = [
    "login", "signin", "verify", "update", "secure", "account", "banking", "confirm",
    "password", "wallet", "webscr", "suspend", "unlock", "billing", "authenticate",
    "recover", "validate",
]
SHORTENERS = {
    "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly", "cutt.ly",
    "rebrand.ly", "shorturl.at", "tiny.cc", "rb.gy",
}
SUSPICIOUS_TLDS = {
    "zip", "mov", "xyz", "top", "tk", "ml", "ga", "cf", "gq", "click", "country", "work",
    "support", "loan", "icu", "buzz", "rest", "cyou", "monster", "men", "review",
}
BRANDS = [
    "paypal", "apple", "google", "microsoft", "amazon", "facebook", "netflix", "instagram",
    "dhl", "fedex", "bkash", "nagad", "whatsapp", "linkedin", "binance", "coinbase", "steam", "adobe",
]
MULTI_PART_SUFFIXES = {
    "co.uk", "org.uk", "ac.uk", "gov.uk", "com.au", "co.in", "co.jp", "com.br", "com.bd",
    "net.bd", "org.bd", "edu.bd", "gov.bd", "ac.bd", "co.nz", "co.za",
}

FEATURE_NAMES = [
    "url_length", "hostname_length", "path_length", "query_length", "num_dots", "num_hyphens",
    "num_underscores", "num_slashes", "num_digits", "num_special_chars", "digit_ratio",
    "hostname_digit_ratio", "has_ip_host", "has_at_symbol", "uses_https", "num_subdomains",
    "has_port", "suspicious_tld", "num_suspicious_keywords", "has_punycode", "is_shortener",
    "domain_entropy", "has_double_slash_in_path", "num_encoded_chars", "brand_impersonation",
    "path_depth", "num_query_params", "hostname_hyphens",
]


def registered_domain(hostname: str) -> tuple[str, str]:
    """Return (subdomain, registered_domain) using a small built-in suffix list."""
    parts = hostname.split(".")
    if len(parts) < 2:
        return "", hostname
    n = 3 if ".".join(parts[-2:]) in MULTI_PART_SUFFIXES and len(parts) >= 3 else 2
    return ".".join(parts[:-n]), ".".join(parts[-n:])


def _entropy(s: str) -> float:
    if not s:
        return 0.0
    return -sum((s.count(c) / len(s)) * math.log2(s.count(c) / len(s)) for c in set(s))


def _is_ip(host: str) -> bool:
    try:
        ipaddress.ip_address(host)
        return True
    except ValueError:
        return False


def parse_url(url: str):
    """Parse a URL string; adds http:// when no scheme is present (for analysis only)."""
    raw = url.strip()
    if not re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*://", raw):
        raw = "http://" + raw
    return raw, urlparse(raw)


def extract_features(url: str) -> dict:
    raw, p = parse_url(url)
    host = (p.hostname or "").lower()
    path, query = p.path or "", p.query or ""
    sub, reg = registered_domain(host)
    reg_label = reg.split(".")[0] if reg else host
    tld = host.rsplit(".", 1)[-1] if "." in host else ""
    is_ip = _is_ip(host)
    lowered = raw.lower()
    digits = sum(c.isdigit() for c in raw)
    host_digits = sum(c.isdigit() for c in host)

    brand_hit = 0
    if not is_ip:
        for b in BRANDS:
            if reg_label == b:
                continue
            tokens = re.split(r"[-_]", reg_label)
            if b in sub or b in tokens or b in path.lower():
                brand_hit = 1
                break

    try:
        port = p.port
    except ValueError:
        port = None

    return {
        "url_length": len(raw),
        "hostname_length": len(host),
        "path_length": len(path),
        "query_length": len(query),
        "num_dots": raw.count("."),
        "num_hyphens": raw.count("-"),
        "num_underscores": raw.count("_"),
        "num_slashes": raw.count("/"),
        "num_digits": digits,
        "num_special_chars": sum(raw.count(c) for c in "@?&=%#~$!*"),
        "digit_ratio": round(digits / len(raw), 4) if raw else 0.0,
        "hostname_digit_ratio": round(host_digits / len(host), 4) if host else 0.0,
        "has_ip_host": int(is_ip),
        "has_at_symbol": int("@" in raw),
        "uses_https": int(p.scheme == "https"),
        "num_subdomains": len([s for s in sub.split(".") if s]) if sub and not is_ip else 0,
        "has_port": int(port is not None and port not in (80, 443)),
        "suspicious_tld": int(tld in SUSPICIOUS_TLDS),
        "num_suspicious_keywords": sum(k in lowered for k in SUSPICIOUS_KEYWORDS),
        "has_punycode": int("xn--" in host),
        "is_shortener": int(host in SHORTENERS or reg in SHORTENERS),
        "domain_entropy": round(_entropy(reg_label), 4),
        "has_double_slash_in_path": int("//" in path),
        "num_encoded_chars": len(re.findall(r"%[0-9a-fA-F]{2}", raw)),
        "brand_impersonation": brand_hit,
        "path_depth": len([s for s in path.split("/") if s]),
        "num_query_params": len([q for q in query.split("&") if q]),
        "hostname_hyphens": host.count("-"),
    }


def features_vector(features: dict) -> list[float]:
    return [float(features[n]) for n in FEATURE_NAMES]
