"""Checks the sign-in token Google gives a customer's browser.

The token is a JWT signed by Google. It is only trusted when the signature
matches one of Google's published keys, it was issued for this site's own
client ID, it has not expired, and Google has verified the email address.
"""
import json
import logging
import threading
import time
import urllib.request
from typing import Optional

from jose import JWTError, jwt

from app.config import settings

logger = logging.getLogger(__name__)

GOOGLE_KEYS_URL = "https://www.googleapis.com/oauth2/v3/certs"
GOOGLE_ISSUERS = ("https://accounts.google.com", "accounts.google.com")
KEYS_LIFETIME_SECONDS = 3600

_keys: Optional[dict] = None
_keys_fetched_at = 0.0
_lock = threading.Lock()


def _fetch_google_keys() -> dict:
    with urllib.request.urlopen(GOOGLE_KEYS_URL, timeout=6) as response:
        return json.loads(response.read().decode("utf-8"))


def _google_keys(force: bool = False) -> dict:
    global _keys, _keys_fetched_at
    with _lock:
        stale = time.time() - _keys_fetched_at > KEYS_LIFETIME_SECONDS
        if force or _keys is None or stale:
            _keys = _fetch_google_keys()
            _keys_fetched_at = time.time()
        return _keys


class GoogleSignInError(Exception):
    """The token is not one this site can trust."""


def verify_google_credential(credential: str) -> dict:
    """Return the verified claims (sub, email, name), or raise GoogleSignInError."""
    if not settings.google_client_id:
        raise GoogleSignInError("Google sign-in is not switched on")

    claims = None
    # Google rotates its keys; on a failure, fetch them fresh once and retry.
    for attempt in range(2):
        try:
            keys = _google_keys(force=attempt == 1)
        except Exception as error:
            logger.exception("Could not fetch Google's signing keys")
            raise GoogleSignInError("Google could not be reached") from error
        try:
            claims = jwt.decode(
                credential,
                keys,
                algorithms=["RS256"],
                audience=settings.google_client_id,
                options={"verify_at_hash": False},
            )
            break
        except JWTError as error:
            if attempt == 1:
                raise GoogleSignInError("The Google sign-in could not be verified") from error

    if claims.get("iss") not in GOOGLE_ISSUERS:
        raise GoogleSignInError("The sign-in did not come from Google")
    if not claims.get("sub") or not claims.get("email"):
        raise GoogleSignInError("Google did not share an email address")
    if claims.get("email_verified") not in (True, "true"):
        raise GoogleSignInError("Google has not verified this email address")
    return claims
