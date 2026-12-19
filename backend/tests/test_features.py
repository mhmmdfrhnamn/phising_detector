import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "ml" / "src"))

from features import FEATURE_NAMES, extract_features, normalize_url, parse_url  # noqa: E402


def test_all_features_present_and_numeric():
    f = extract_features("https://www.google.com/search?q=test")
    assert list(f.keys()) == FEATURE_NAMES
    assert all(isinstance(v, float) for v in f.values())


def test_normalize_adds_scheme():
    assert normalize_url("example.com").startswith("http://")
    assert normalize_url("https://example.com") == "https://example.com"


def test_ip_detection():
    assert extract_features("http://192.168.10.5/login")["has_ip"] == 1
    assert extract_features("https://example.com")["has_ip"] == 0


def test_www_and_scheme_do_not_change_lexical_features():
    a = extract_features("https://www.example.com")
    b = extract_features("example.com")
    assert a["url_length"] == b["url_length"]
    assert a["num_dots"] == b["num_dots"]
    assert a["num_subdomains"] == b["num_subdomains"] == 0


def test_typosquat_detected():
    assert extract_features("https://paypa1.com/signin")["brand_typosquat"] == 1
    assert extract_features("https://www.paypal.com/signin")["brand_typosquat"] == 0


def test_brand_abuse_in_subdomain():
    f = extract_features("http://paypal.com.secure-update.xyz/login")
    assert f["brand_in_subdomain_or_path"] == 1
    assert f["is_suspicious_tld"] == 1
    assert f["num_suspicious_keywords"] >= 2


def test_shortener_and_punycode():
    assert extract_features("https://bit.ly/3abcd")["is_shortener"] == 1
    assert extract_features("http://xn--pypal-4ve.com")["has_punycode"] == 1


def test_parse_registered_domain():
    p = parse_url("https://login.bca.co.id/path")
    assert p["registered_domain"] == "bca.co.id"
    assert p["subdomain"] == "login"


def test_garbage_input_does_not_crash():
    for u in ["", "   ", "http://[::1", "javascript:alert(1)", "a" * 3000]:
        extract_features(u)
