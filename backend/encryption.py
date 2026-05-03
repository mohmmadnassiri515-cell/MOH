"""
AES-256-GCM field-level encryption for sensitive medical data.
Equivalent protection to SQLCipher for NoSQL stores.
"""
import os
import base64
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.hkdf import HKDF

_CACHE: dict = {}


def _get_key() -> bytes:
    if "key" in _CACHE:
        return _CACHE["key"]
    secret = os.environ.get("ENCRYPTION_SECRET") or os.environ.get("JWT_SECRET", "")
    if not secret:
        raise RuntimeError("ENCRYPTION_SECRET or JWT_SECRET must be set")
    # Derive a 256-bit key from the secret
    hkdf = HKDF(algorithm=hashes.SHA256(), length=32, salt=b"pulse-life-v1", info=b"field-aes-gcm")
    key = hkdf.derive(secret.encode("utf-8"))
    _CACHE["key"] = key
    return key


def encrypt_str(plain: str) -> str:
    if plain is None:
        return None
    aes = AESGCM(_get_key())
    nonce = os.urandom(12)
    ct = aes.encrypt(nonce, plain.encode("utf-8"), None)
    return "enc::" + base64.b64encode(nonce + ct).decode("utf-8")


def decrypt_str(value):
    if value is None:
        return None
    if not isinstance(value, str) or not value.startswith("enc::"):
        return value
    raw = base64.b64decode(value[5:])
    nonce, ct = raw[:12], raw[12:]
    aes = AESGCM(_get_key())
    try:
        return aes.decrypt(nonce, ct, None).decode("utf-8")
    except Exception:
        return value


# Fields that contain PHI (Protected Health Information) and must be encrypted
SENSITIVE_STR_FIELDS = [
    "emergency_contact_name",
    "emergency_contact_phone",
    "home_address",
    "blood_type",
]
SENSITIVE_LIST_FIELDS = ["allergies", "medications", "chronic_conditions"]


def encrypt_profile(doc: dict) -> dict:
    for f in SENSITIVE_STR_FIELDS:
        if doc.get(f):
            doc[f] = encrypt_str(str(doc[f]))
    for f in SENSITIVE_LIST_FIELDS:
        items = doc.get(f) or []
        doc[f] = [encrypt_str(str(x)) for x in items]
    return doc


def decrypt_profile(doc: dict) -> dict:
    if not doc:
        return doc
    for f in SENSITIVE_STR_FIELDS:
        if doc.get(f):
            doc[f] = decrypt_str(doc[f])
    for f in SENSITIVE_LIST_FIELDS:
        items = doc.get(f) or []
        doc[f] = [decrypt_str(x) for x in items]
    return doc
