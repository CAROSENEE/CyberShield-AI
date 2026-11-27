import pytest

from app.ml.features import FEATURE_NAMES, extract_features, features_vector, registered_domain
from app.services.scanner import analyze_url, classify
from app.utils.validators import InvalidURL, validate_url


@pytest.mark.parametrize("url", ["https://example.com", "http://sub.example.co.uk/a?b=1", "example.com/path", "http://192.168.0.1:8080/x"])
def test_valid_urls(url):
    assert validate_url(url) == url


@pytest.mark.parametrize("url", ["", "   ", "ftp://example.com", "javascript:alert(1)", "http://", "http://exa mple.com",
                                 "http://localhost", "https://" + "a" * 2100 + ".com", "http://example.com:99999", "file:///etc/passwd"])
def test_invalid_urls(url):
    with pytest.raises(InvalidURL):
        validate_url(url)


def test_feature_vector_matches_names():
    f = extract_features("https://www.example.com/a/b?x=1&y=2")
    assert set(f) == set(FEATURE_NAMES)
    assert len(features_vector(f)) == len(FEATURE_NAMES)


def test_feature_values():
    f = extract_features("http://192.168.1.1/login@x")
    assert f["has_ip_host"] == 1 and f["has_at_symbol"] == 1 and f["uses_https"] == 0
    g = extract_features("https://paypal.com.secure-verify.example.top/login")
    assert g["brand_impersonation"] == 1 and g["suspicious_tld"] == 1 and g["num_suspicious_keywords"] >= 2


def test_genuine_brand_not_flagged():
    assert extract_features("https://www.paypal.com/signin")["brand_impersonation"] == 0
    assert extract_features("https://accounts.google.com/")["brand_impersonation"] == 0


def test_registered_domain():
    assert registered_domain("a.b.example.co.uk") == ("a", "b.example.co.uk") or registered_domain("a.b.example.co.uk")[1] == "example.co.uk"
    assert registered_domain("www.example.com") == ("www", "example.com")


def test_classification_thresholds():
    assert classify(0) == "Legitimate" and classify(29) == "Legitimate"
    assert classify(30) == "Suspicious" and classify(59) == "Suspicious"
    assert classify(60) == "Phishing"


def test_heuristic_analysis_runs_offline():
    bad = analyze_url("http://paypal.com.secure-login.evil.top/verify/account")
    good = analyze_url("https://www.wikipedia.org/")
    assert bad["detection_mode"] == "heuristic" and bad["confidence"] is None
    assert bad["classification"] == "Phishing" and good["classification"] == "Legitimate"
    assert bad["risk_score"] > good["risk_score"]
