from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import uuid
import logging
import bcrypt
import jwt
from datetime import datetime, timezone, timedelta
from typing import List, Optional

from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr

from encryption import encrypt_profile, decrypt_profile

# ============= Config =============
MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
JWT_SECRET = os.environ["JWT_SECRET"]
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_MIN = 60 * 24 * 30  # 30 days (mobile)

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

app = FastAPI(title="Pulse of Life API")
api_router = APIRouter(prefix="/api")
security = HTTPBearer(auto_error=False)

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)


# ============= Helpers =============
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))


def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_MIN),
        "type": "access",
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


async def get_current_user(
    request: Request,
    creds: Optional[HTTPAuthorizationCredentials] = Depends(security),
) -> dict:
    token = None
    if creds and creds.credentials:
        token = creds.credentials
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="غير مصادق عليه")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
        if not user:
            raise HTTPException(status_code=401, detail="المستخدم غير موجود")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="انتهت صلاحية الجلسة")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="جلسة غير صالحة")


# ============= Models =============
class RegisterInput(BaseModel):
    name: str
    email: EmailStr
    phone: str
    password: str = Field(min_length=6)


class LoginInput(BaseModel):
    email: EmailStr
    password: str


class MedicalProfileInput(BaseModel):
    date_of_birth: Optional[str] = None
    gender: Optional[str] = None
    blood_type: Optional[str] = None
    height_cm: Optional[int] = None
    weight_kg: Optional[int] = None
    allergies: List[str] = []
    medications: List[str] = []
    chronic_conditions: List[str] = []
    emergency_contact_name: str
    emergency_contact_phone: str
    home_address: Optional[str] = None
    # thresholds for auto-alert
    bpm_min: int = 50
    bpm_max: int = 130
    spo2_min: int = 92
    temp_max: float = 38.5


class VitalReading(BaseModel):
    bpm: int
    spo2: int
    temperature: float
    steps: Optional[int] = 0
    recorded_at: Optional[str] = None


class AlertCreate(BaseModel):
    alert_type: str  # "sos_manual" | "auto_vital_critical" | "fall_detected"
    message: Optional[str] = None
    bpm: Optional[int] = None
    spo2: Optional[int] = None
    temperature: Optional[float] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class DeviceStatus(BaseModel):
    connected: bool = True
    device_name: str = "Pulse Watch Pro"
    battery: int = 85
    last_sync: Optional[str] = None


# ============= Auth Endpoints =============
@api_router.post("/auth/register")
async def register(data: RegisterInput):
    email = data.email.lower().strip()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="البريد الإلكتروني مسجّل مسبقاً")

    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "name": data.name.strip(),
        "email": email,
        "phone": data.phone.strip(),
        "password_hash": hash_password(data.password),
        "medical_profile_completed": False,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.users.insert_one(user_doc)
    token = create_access_token(user_id, email)
    return {
        "token": token,
        "user": {
            "id": user_id,
            "name": user_doc["name"],
            "email": email,
            "phone": user_doc["phone"],
            "medical_profile_completed": False,
        },
    }


@api_router.post("/auth/login")
async def login(data: LoginInput):
    email = data.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="البريد أو كلمة المرور غير صحيحة")
    token = create_access_token(user["id"], email)
    return {
        "token": token,
        "user": {
            "id": user["id"],
            "name": user["name"],
            "email": user["email"],
            "phone": user["phone"],
            "medical_profile_completed": user.get("medical_profile_completed", False),
        },
    }


@api_router.get("/auth/me")
async def me(current=Depends(get_current_user)):
    return current


# ============= Medical Profile =============
@api_router.get("/medical-profile")
async def get_medical_profile(current=Depends(get_current_user)):
    profile = await db.medical_profiles.find_one({"user_id": current["id"]}, {"_id": 0})
    if profile:
        profile = decrypt_profile(profile)
    return profile or {}


@api_router.post("/medical-profile")
async def save_medical_profile(data: MedicalProfileInput, current=Depends(get_current_user)):
    profile_doc = data.dict()
    profile_doc["user_id"] = current["id"]
    profile_doc["updated_at"] = datetime.now(timezone.utc).isoformat()
    encrypted = encrypt_profile(dict(profile_doc))
    await db.medical_profiles.update_one(
        {"user_id": current["id"]}, {"$set": encrypted}, upsert=True
    )
    await db.users.update_one(
        {"id": current["id"]}, {"$set": {"medical_profile_completed": True}}
    )
    return {"success": True, "profile": profile_doc}


# ============= Device =============
@api_router.get("/device/status")
async def device_status(current=Depends(get_current_user)):
    doc = await db.devices.find_one({"user_id": current["id"]}, {"_id": 0})
    if not doc:
        doc = {
            "user_id": current["id"],
            "connected": True,
            "device_name": "Pulse Watch Pro",
            "battery": 87,
            "last_sync": datetime.now(timezone.utc).isoformat(),
        }
        await db.devices.insert_one(doc.copy())
    return {k: v for k, v in doc.items() if k != "user_id"}


@api_router.post("/device/toggle")
async def device_toggle(current=Depends(get_current_user)):
    doc = await db.devices.find_one({"user_id": current["id"]})
    connected = not (doc.get("connected", True) if doc else True)
    await db.devices.update_one(
        {"user_id": current["id"]},
        {"$set": {
            "connected": connected,
            "device_name": "Pulse Watch Pro",
            "battery": 87,
            "last_sync": datetime.now(timezone.utc).isoformat(),
        }},
        upsert=True,
    )
    return {"connected": connected}


# ============= Vitals =============
@api_router.post("/vitals")
async def ingest_vital(data: VitalReading, current=Depends(get_current_user)):
    now_iso = data.recorded_at or datetime.now(timezone.utc).isoformat()
    doc = {
        "id": str(uuid.uuid4()),
        "user_id": current["id"],
        "bpm": data.bpm,
        "spo2": data.spo2,
        "temperature": data.temperature,
        "steps": data.steps or 0,
        "recorded_at": now_iso,
    }
    await db.vitals.insert_one(doc.copy())

    # Auto-alert on threshold breach
    profile = await db.medical_profiles.find_one({"user_id": current["id"]})
    if profile:
        profile = decrypt_profile(profile)
    triggered = None
    if profile:
        if data.bpm > profile.get("bpm_max", 130) or data.bpm < profile.get("bpm_min", 50):
            triggered = f"معدل ضربات القلب خارج النطاق الآمن ({data.bpm} BPM)"
        elif data.spo2 < profile.get("spo2_min", 92):
            triggered = f"انخفاض نسبة الأكسجين ({data.spo2}%)"
        elif data.temperature > profile.get("temp_max", 38.5):
            triggered = f"ارتفاع في درجة الحرارة ({data.temperature}°)"

    alert_created = None
    if triggered:
        # avoid spam: only create if last auto alert > 2 min ago
        recent = await db.alerts.find_one(
            {"user_id": current["id"], "alert_type": "auto_vital_critical"},
            sort=[("created_at", -1)],
        )
        can_create = True
        if recent:
            recent_dt = datetime.fromisoformat(recent["created_at"])
            if (datetime.now(timezone.utc) - recent_dt).total_seconds() < 120:
                can_create = False
        if can_create:
            alert_doc = {
                "id": str(uuid.uuid4()),
                "user_id": current["id"],
                "alert_type": "auto_vital_critical",
                "message": triggered,
                "bpm": data.bpm,
                "spo2": data.spo2,
                "temperature": data.temperature,
                "latitude": None,
                "longitude": None,
                "status": "sent",
                "emergency_contact_notified": bool(profile.get("emergency_contact_phone")),
                "emergency_contact_phone": profile.get("emergency_contact_phone"),
                "created_at": datetime.now(timezone.utc).isoformat(),
            }
            await db.alerts.insert_one(alert_doc.copy())
            alert_created = {k: v for k, v in alert_doc.items() if k != "user_id"}

    return {"saved": True, "alert": alert_created}


@api_router.get("/vitals/latest")
async def latest_vital(current=Depends(get_current_user)):
    doc = await db.vitals.find_one(
        {"user_id": current["id"]}, {"_id": 0, "user_id": 0}, sort=[("recorded_at", -1)]
    )
    return doc or {}


@api_router.get("/vitals/history")
async def vitals_history(limit: int = 50, current=Depends(get_current_user)):
    cursor = db.vitals.find(
        {"user_id": current["id"]}, {"_id": 0, "user_id": 0}
    ).sort("recorded_at", -1).limit(limit)
    items = await cursor.to_list(length=limit)
    return list(reversed(items))


# ============= Alerts / SOS =============
@api_router.post("/alerts")
async def create_alert(data: AlertCreate, current=Depends(get_current_user)):
    profile = await db.medical_profiles.find_one({"user_id": current["id"]})
    if profile:
        profile = decrypt_profile(profile)
    ec_phone = profile.get("emergency_contact_phone") if profile else None
    ec_name = profile.get("emergency_contact_name") if profile else None

    alert_doc = {
        "id": str(uuid.uuid4()),
        "user_id": current["id"],
        "alert_type": data.alert_type,
        "message": data.message or "نداء استغاثة",
        "bpm": data.bpm,
        "spo2": data.spo2,
        "temperature": data.temperature,
        "latitude": data.latitude,
        "longitude": data.longitude,
        "status": "sent",
        "emergency_contact_notified": bool(ec_phone),
        "emergency_contact_phone": ec_phone,
        "emergency_contact_name": ec_name,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.alerts.insert_one(alert_doc.copy())
    return {k: v for k, v in alert_doc.items() if k not in ("user_id",)}


@api_router.get("/alerts")
async def list_alerts(current=Depends(get_current_user)):
    cursor = db.alerts.find(
        {"user_id": current["id"]}, {"_id": 0, "user_id": 0}
    ).sort("created_at", -1).limit(100)
    return await cursor.to_list(length=100)


@api_router.delete("/alerts/{alert_id}")
async def delete_alert(alert_id: str, current=Depends(get_current_user)):
    r = await db.alerts.delete_one({"id": alert_id, "user_id": current["id"]})
    return {"deleted": r.deleted_count}


@api_router.get("/")
async def root():
    return {"app": "Pulse of Life API", "status": "ok"}


# ============= App Setup =============
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup():
    await db.users.create_index("email", unique=True)
    await db.medical_profiles.create_index("user_id", unique=True)
    await db.vitals.create_index([("user_id", 1), ("recorded_at", -1)])
    await db.alerts.create_index([("user_id", 1), ("created_at", -1)])
    logger.info("Pulse of Life API started")


@app.on_event("shutdown")
async def shutdown():
    client.close()
