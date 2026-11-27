import re

from app.ml.features import parse_url

MAX_URL_LENGTH = 2048
_CONTROL = re.compile(r"[\x00-\x20\x7f]")
_HOST = re.compile(r"^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9-]{2,63}$|^\[?[0-9a-f:.]+\]?$")


class InvalidURL(ValueError):
    pass


def validate_url(url: str) -> str:
    """Validate a user-submitted URL string. Returns the cleaned string or raises InvalidURL."""
    if not isinstance(url, str):
        raise InvalidURL("URL must be a string.")
    url = url.strip()
    if not url:
        raise InvalidURL("URL is required.")
    if len(url) > MAX_URL_LENGTH:
        raise InvalidURL(f"URL is longer than {MAX_URL_LENGTH} characters.")
    if _CONTROL.search(url):
        raise InvalidURL("URL must not contain spaces or control characters.")
    scheme = re.match(r"^([a-zA-Z][a-zA-Z0-9+.-]*)://", url)
    if scheme and scheme.group(1).lower() not in ("http", "https"):
        raise InvalidURL("Only http and https URLs can be analysed.")
    if not scheme and "://" in url:
        raise InvalidURL("Malformed URL scheme.")
    try:
        _, p = parse_url(url)
        host = (p.hostname or "").lower()
        p.port  # noqa: B018 - raises ValueError on invalid port
    except ValueError:
        raise InvalidURL("Malformed URL.")
    if not host or not _HOST.match(host):
        raise InvalidURL("URL must contain a valid hostname or IP address.")
    return url
