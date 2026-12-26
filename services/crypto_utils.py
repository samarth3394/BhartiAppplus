"""Symmetric encryption helpers (Fernet) for secrets stored in DB JSON fields."""

from __future__ import annotations

import base64
import hashlib
import os
from typing import Optional

from cryptography.fernet import Fernet, InvalidToken

_PREFIX = "enc:v1:"


def _get_fernet() -> Fernet:
    raw_secret = (
        os.getenv("ENCRYPTION_KEY")
        or os.getenv("SECRET_KEY")
        or "brexal-dev-fallback-secret-change-in-production"
    )
    digest = hashlib.sha256(raw_secret.encode("utf-8")).digest()
    key = base64.urlsafe_b64encode(digest)
    return Fernet(key)


def is_encrypted(value: Optional[str]) -> bool:
    return isinstance(value, str) and value.startswith(_PREFIX)


def encrypt_secret(value: Optional[str]) -> Optional[str]:
    if not value:
        return value
    if is_encrypted(value):
        return value
    token = _get_fernet().encrypt(value.encode("utf-8")).decode("utf-8")
    return f"{_PREFIX}{token}"


def decrypt_secret(value: Optional[str]) -> Optional[str]:
    if not value or not isinstance(value, str):
        return None
    if not is_encrypted(value):
        return value
    raw = value[len(_PREFIX):]
    try:
        return _get_fernet().decrypt(raw.encode("utf-8")).decode("utf-8")
    except InvalidToken:
        return None
