"""مهن العراق - Iraq Professions Backend API."""
from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import uuid
import math
import json
import logging
import secrets
import asyncio
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Dict, Any

import jwt
import bcrypt
from fastapi import (
    FastAPI,
    APIRouter,
    HTTPException,
    Depends,
    Request,
    WebSocket,
    WebSocketDisconnect,
    Query,
    status,
)
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field


# --------------------------------------------------------------------------- #
# Config & Logging
# --------------------------------------------------------------------------- #
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger("mihan-iraq")

JWT_SECRET = os.environ.get("JWT_SECRET", "mihan-iraq-default-secret-change-me")
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_TTL_DAYS = 30  # mobile tokens live longer

ADMIN_PHONE = os.environ.get("ADMIN_PHONE", "07700000000")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "admin123")

# MongoDB
mongo_url = os.environ["MONGO_URL"]
db_name = os.environ["DB_NAME"]
client = AsyncIOMotorClient(mongo_url)
db = client[db_name]

# FastAPI
app = FastAPI(title="مهن العراق API", version="1.0.0")
api_router = APIRouter(prefix="/api")
bearer_scheme = HTTPBearer(auto_error=False)


# --------------------------------------------------------------------------- #
# Helpers
# --------------------------------------------------------------------------- #
def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def new_id() -> str:
    return str(uuid.uuid4())


def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")


def verify_password(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def create_token(user_id: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "role": role,
        "exp": now_utc() + timedelta(days=ACCESS_TOKEN_TTL_DAYS),
        "iat": now_utc(),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def decode_token(token: str) -> Dict[str, Any]:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


def normalize_phone(phone: str) -> str:
    digits = "".join(ch for ch in phone if ch.isdigit())
    # Normalize Iraqi numbers to leading 0 local format
    if digits.startswith("964"):
        digits = "0" + digits[3:]
    if not digits.startswith("0") and len(digits) == 10:
        digits = "0" + digits
    return digits


def sanitize_user(user: Dict[str, Any]) -> Dict[str, Any]:
    out = {k: v for k, v in user.items() if k not in ("_id", "password_hash")}
    return out


def sanitize_doc(doc: Dict[str, Any]) -> Dict[str, Any]:
    return {k: v for k, v in doc.items() if k != "_id"}


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    R = 6371.0
    lat1_r, lat2_r = math.radians(lat1), math.radians(lat2)
    dlat = math.radians(lat2 - lat1)
    dlng = math.radians(lng2 - lng1)
    a = math.sin(dlat / 2) ** 2 + math.cos(lat1_r) * math.cos(lat2_r) * math.sin(dlng / 2) ** 2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c


async def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> Dict[str, Any]:
    if credentials is None or not credentials.credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    payload = decode_token(credentials.credentials)
    user = await db.users.find_one({"id": payload["sub"]})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


async def require_role(user: Dict[str, Any], roles: List[str]) -> Dict[str, Any]:
    if user.get("role") not in roles:
        raise HTTPException(status_code=403, detail="Forbidden")
    return user


# --------------------------------------------------------------------------- #
# Pydantic Models
# --------------------------------------------------------------------------- #
class RegisterIn(BaseModel):
    name: str
    phone: str
    password: str
    role: str = Field(pattern="^(customer|technician)$")
    # Technician-specific (optional on customer)
    category_id: Optional[str] = None
    city: Optional[str] = None
    experience_years: Optional[int] = 0
    bio: Optional[str] = None
    avatar: Optional[str] = None  # base64


class LoginIn(BaseModel):
    phone: str
    password: str


class UpdateProfileIn(BaseModel):
    name: Optional[str] = None
    bio: Optional[str] = None
    city: Optional[str] = None
    category_id: Optional[str] = None
    experience_years: Optional[int] = None
    avatar: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    is_available: Optional[bool] = None
    gallery: Optional[List[str]] = None  # list of base64


class CategoryIn(BaseModel):
    name_ar: str
    name_en: str
    icon: str = "wrench"
    estimated_price: int = 0


class OrderCreateIn(BaseModel):
    technician_id: str
    category_id: str
    description: str
    address: str
    lat: Optional[float] = None
    lng: Optional[float] = None
    images: Optional[List[str]] = None  # base64


class OrderActionIn(BaseModel):
    action: str  # accept | reject | complete | cancel


class RatingIn(BaseModel):
    order_id: str
    quality: int  # 1-5
    price: int
    timing: int
    comment: Optional[str] = None


class ChatSendIn(BaseModel):
    to_user_id: str
    body: Optional[str] = None
    image: Optional[str] = None  # base64
    location: Optional[Dict[str, float]] = None  # {"lat","lng"}


class ReceiptIn(BaseModel):
    order_id: str
    items: List[Dict[str, Any]]  # [{name, qty, price}]
    total: int
    signature: Optional[str] = None  # base64


class WalletTopupIn(BaseModel):
    amount: int
    method: str  # zaincash | mastercard | cash


# --------------------------------------------------------------------------- #
# Startup: seed admin, categories, test users, indexes
# --------------------------------------------------------------------------- #
DEFAULT_CATEGORIES = [
    {"name_ar": "كهربائي", "name_en": "Electrician", "icon": "zap", "estimated_price": 25000},
    {"name_ar": "سباك", "name_en": "Plumber", "icon": "droplet", "estimated_price": 20000},
    {"name_ar": "فني تكييف", "name_en": "AC Technician", "icon": "wind", "estimated_price": 35000},
    {"name_ar": "نجار", "name_en": "Carpenter", "icon": "hammer", "estimated_price": 30000},
    {"name_ar": "صباغ", "name_en": "Painter", "icon": "paintbrush", "estimated_price": 40000},
    {"name_ar": "مهندس", "name_en": "Engineer", "icon": "hard-hat", "estimated_price": 50000},
    {"name_ar": "بناء", "name_en": "Mason", "icon": "layers", "estimated_price": 45000},
    {"name_ar": "حداد", "name_en": "Blacksmith", "icon": "anvil", "estimated_price": 35000},
]


async def seed_data() -> None:
    # Indexes
    await db.users.create_index("id", unique=True)
    await db.users.create_index("phone", unique=True)
    await db.categories.create_index("id", unique=True)
    await db.orders.create_index("id", unique=True)
    await db.chats.create_index([("room_id", 1), ("created_at", 1)])

    # Admin
    admin = await db.users.find_one({"phone": ADMIN_PHONE})
    if admin is None:
        admin_doc = {
            "id": new_id(),
            "name": "مدير النظام",
            "phone": ADMIN_PHONE,
            "password_hash": hash_password(ADMIN_PASSWORD),
            "role": "admin",
            "created_at": now_utc().isoformat(),
        }
        await db.users.insert_one(admin_doc)
        logger.info("Seeded admin user %s", ADMIN_PHONE)
    else:
        # Keep admin password in sync with .env
        if not verify_password(ADMIN_PASSWORD, admin["password_hash"]):
            await db.users.update_one(
                {"phone": ADMIN_PHONE},
                {"$set": {"password_hash": hash_password(ADMIN_PASSWORD)}},
            )

    # Categories
    if await db.categories.count_documents({}) == 0:
        docs = [
            {"id": new_id(), **c, "created_at": now_utc().isoformat()}
            for c in DEFAULT_CATEGORIES
        ]
        await db.categories.insert_many(docs)
        logger.info("Seeded %d categories", len(docs))

    # Test customer
    if await db.users.find_one({"phone": "07810000001"}) is None:
        await db.users.insert_one(
            {
                "id": new_id(),
                "name": "زبون تجريبي",
                "phone": "07810000001",
                "password_hash": hash_password("test123"),
                "role": "customer",
                "created_at": now_utc().isoformat(),
            }
        )

    # Test technician (electrician)
    if await db.users.find_one({"phone": "07810000002"}) is None:
        cat = await db.categories.find_one({"name_en": "Electrician"})
        await db.users.insert_one(
            {
                "id": new_id(),
                "name": "أحمد الكهربائي",
                "phone": "07810000002",
                "password_hash": hash_password("test123"),
                "role": "technician",
                "category_id": cat["id"] if cat else None,
                "city": "بغداد",
                "experience_years": 8,
                "bio": "كهربائي محترف مع خبرة 8 سنوات في تمديدات المنازل والمحلات التجارية.",
                "avatar": None,
                "gallery": [],
                "lat": 33.3152,
                "lng": 44.3661,
                "is_available": True,
                "is_verified": True,
                "is_approved": True,
                "rating_avg": 4.7,
                "rating_count": 23,
                "wallet_balance": 0,
                "subscription_expires": (now_utc() + timedelta(days=30)).isoformat(),
                "created_at": now_utc().isoformat(),
            }
        )

    # Second test technician (plumber)
    if await db.users.find_one({"phone": "07810000003"}) is None:
        cat = await db.categories.find_one({"name_en": "Plumber"})
        await db.users.insert_one(
            {
                "id": new_id(),
                "name": "علي السباك",
                "phone": "07810000003",
                "password_hash": hash_password("test123"),
                "role": "technician",
                "category_id": cat["id"] if cat else None,
                "city": "بغداد",
                "experience_years": 5,
                "bio": "سباك محترف لكافة أعمال السباكة المنزلية.",
                "avatar": None,
                "gallery": [],
                "lat": 33.3200,
                "lng": 44.3700,
                "is_available": True,
                "is_verified": False,
                "is_approved": True,
                "rating_avg": 4.3,
                "rating_count": 12,
                "wallet_balance": 0,
                "subscription_expires": (now_utc() + timedelta(days=15)).isoformat(),
                "created_at": now_utc().isoformat(),
            }
        )


@app.on_event("startup")
async def on_startup() -> None:
    try:
        await seed_data()
    except Exception as e:
        logger.exception("seed error: %s", e)


@app.on_event("shutdown")
async def on_shutdown() -> None:
    client.close()


# --------------------------------------------------------------------------- #
# Auth endpoints
# --------------------------------------------------------------------------- #
@api_router.get("/")
async def root():
    return {"ok": True, "service": "مهن العراق API"}


@api_router.post("/auth/register")
async def register(body: RegisterIn):
    phone = normalize_phone(body.phone)
    if await db.users.find_one({"phone": phone}):
        raise HTTPException(status_code=400, detail="رقم الهاتف مسجل مسبقاً")
    doc: Dict[str, Any] = {
        "id": new_id(),
        "name": body.name.strip(),
        "phone": phone,
        "password_hash": hash_password(body.password),
        "role": body.role,
        "avatar": body.avatar,
        "created_at": now_utc().isoformat(),
    }
    if body.role == "technician":
        doc.update(
            {
                "category_id": body.category_id,
                "city": body.city or "بغداد",
                "experience_years": body.experience_years or 0,
                "bio": body.bio or "",
                "gallery": [],
                "lat": 33.3152,
                "lng": 44.3661,
                "is_available": True,
                "is_verified": False,
                "is_approved": False,  # admin must approve
                "rating_avg": 0.0,
                "rating_count": 0,
                "wallet_balance": 0,
                "subscription_expires": (now_utc() + timedelta(days=7)).isoformat(),
            }
        )
    await db.users.insert_one(doc)
    token = create_token(doc["id"], doc["role"])
    return {"token": token, "user": sanitize_user(doc)}


@api_router.post("/auth/login")
async def login(body: LoginIn):
    phone = normalize_phone(body.phone)
    user = await db.users.find_one({"phone": phone})
    if not user or not verify_password(body.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="رقم الهاتف أو كلمة المرور غير صحيحة")
    token = create_token(user["id"], user["role"])
    return {"token": token, "user": sanitize_user(user)}


@api_router.get("/auth/me")
async def me(user=Depends(get_current_user)):
    return sanitize_user(user)


@api_router.put("/auth/me")
async def update_me(body: UpdateProfileIn, user=Depends(get_current_user)):
    update: Dict[str, Any] = {}
    for k, v in body.model_dump(exclude_unset=True).items():
        update[k] = v
    if update:
        await db.users.update_one({"id": user["id"]}, {"$set": update})
    fresh = await db.users.find_one({"id": user["id"]})
    return sanitize_user(fresh)


# --------------------------------------------------------------------------- #
# Categories
# --------------------------------------------------------------------------- #
@api_router.get("/categories")
async def list_categories():
    cats = await db.categories.find().to_list(500)
    return [sanitize_doc(c) for c in cats]


@api_router.post("/categories")
async def create_category(body: CategoryIn, user=Depends(get_current_user)):
    await require_role(user, ["admin"])
    doc = {"id": new_id(), **body.model_dump(), "created_at": now_utc().isoformat()}
    await db.categories.insert_one(doc)
    return sanitize_doc(doc)


@api_router.put("/categories/{cat_id}")
async def update_category(cat_id: str, body: CategoryIn, user=Depends(get_current_user)):
    await require_role(user, ["admin"])
    res = await db.categories.update_one({"id": cat_id}, {"$set": body.model_dump()})
    if res.matched_count == 0:
        raise HTTPException(404, "Category not found")
    cat = await db.categories.find_one({"id": cat_id})
    return sanitize_doc(cat)


@api_router.delete("/categories/{cat_id}")
async def delete_category(cat_id: str, user=Depends(get_current_user)):
    await require_role(user, ["admin"])
    await db.categories.delete_one({"id": cat_id})
    return {"ok": True}


# --------------------------------------------------------------------------- #
# Technicians
# --------------------------------------------------------------------------- #
@api_router.get("/technicians")
async def list_technicians(
    category_id: Optional[str] = None,
    lat: Optional[float] = None,
    lng: Optional[float] = None,
    sort: Optional[str] = Query(default="rating"),
):
    q: Dict[str, Any] = {"role": "technician", "is_approved": True}
    if category_id:
        q["category_id"] = category_id
    techs = await db.users.find(q).to_list(1000)
    out = []
    for t in techs:
        data = sanitize_user(t)
        if lat is not None and lng is not None and t.get("lat") and t.get("lng"):
            data["distance_km"] = round(
                haversine_km(lat, lng, t["lat"], t["lng"]), 2
            )
        else:
            data["distance_km"] = None
        out.append(data)
    if sort == "rating":
        out.sort(key=lambda x: x.get("rating_avg", 0) or 0, reverse=True)
    elif sort == "nearest":
        out.sort(key=lambda x: x.get("distance_km") or 9999)
    elif sort == "experience":
        out.sort(key=lambda x: x.get("experience_years", 0) or 0, reverse=True)
    return out


@api_router.get("/technicians/{tech_id}")
async def get_technician(tech_id: str):
    t = await db.users.find_one({"id": tech_id, "role": "technician"})
    if not t:
        raise HTTPException(404, "الفني غير موجود")
    data = sanitize_user(t)
    # Load ratings breakdown
    ratings = await db.ratings.find({"technician_id": tech_id}).to_list(200)
    q = p = ti = 0
    for r in ratings:
        q += r.get("quality", 0)
        p += r.get("price", 0)
        ti += r.get("timing", 0)
    n = len(ratings) or 1
    data["ratings_breakdown"] = {
        "quality": round(q / n, 1) if ratings else 0,
        "price": round(p / n, 1) if ratings else 0,
        "timing": round(ti / n, 1) if ratings else 0,
    }
    data["reviews"] = [sanitize_doc(r) for r in ratings[-20:]]
    return data


# --------------------------------------------------------------------------- #
# Orders
# --------------------------------------------------------------------------- #
@api_router.post("/orders")
async def create_order(body: OrderCreateIn, user=Depends(get_current_user)):
    await require_role(user, ["customer"])
    tech = await db.users.find_one({"id": body.technician_id, "role": "technician"})
    if not tech:
        raise HTTPException(404, "الفني غير موجود")
    doc = {
        "id": new_id(),
        "customer_id": user["id"],
        "customer_name": user["name"],
        "customer_phone": user["phone"],
        "technician_id": tech["id"],
        "technician_name": tech["name"],
        "category_id": body.category_id,
        "description": body.description,
        "address": body.address,
        "lat": body.lat,
        "lng": body.lng,
        "images": body.images or [],
        "status": "pending",  # pending|accepted|rejected|completed|cancelled
        "created_at": now_utc().isoformat(),
    }
    await db.orders.insert_one(doc)
    return sanitize_doc(doc)


@api_router.get("/orders")
async def list_orders(user=Depends(get_current_user)):
    if user["role"] == "customer":
        q = {"customer_id": user["id"]}
    elif user["role"] == "technician":
        q = {"technician_id": user["id"]}
    else:
        q = {}
    orders = await db.orders.find(q).sort("created_at", -1).to_list(500)
    return [sanitize_doc(o) for o in orders]


@api_router.post("/orders/{order_id}/action")
async def order_action(order_id: str, body: OrderActionIn, user=Depends(get_current_user)):
    order = await db.orders.find_one({"id": order_id})
    if not order:
        raise HTTPException(404, "الطلب غير موجود")
    new_status = None
    if body.action == "accept" and user["role"] == "technician" and order["technician_id"] == user["id"]:
        new_status = "accepted"
    elif body.action == "reject" and user["role"] == "technician" and order["technician_id"] == user["id"]:
        new_status = "rejected"
    elif body.action == "complete" and user["role"] == "technician" and order["technician_id"] == user["id"]:
        new_status = "completed"
    elif body.action == "cancel" and user["role"] == "customer" and order["customer_id"] == user["id"]:
        new_status = "cancelled"
    else:
        raise HTTPException(403, "إجراء غير مسموح")
    await db.orders.update_one(
        {"id": order_id},
        {"$set": {"status": new_status, "updated_at": now_utc().isoformat()}},
    )
    order = await db.orders.find_one({"id": order_id})
    return sanitize_doc(order)


# --------------------------------------------------------------------------- #
# Ratings
# --------------------------------------------------------------------------- #
@api_router.post("/ratings")
async def create_rating(body: RatingIn, user=Depends(get_current_user)):
    await require_role(user, ["customer"])
    order = await db.orders.find_one({"id": body.order_id, "customer_id": user["id"]})
    if not order:
        raise HTTPException(404, "الطلب غير موجود")
    if order["status"] != "completed":
        raise HTTPException(400, "لا يمكن تقييم طلب غير مكتمل")
    if await db.ratings.find_one({"order_id": body.order_id}):
        raise HTTPException(400, "هذا الطلب تم تقييمه مسبقاً")
    avg = (body.quality + body.price + body.timing) / 3
    doc = {
        "id": new_id(),
        "order_id": body.order_id,
        "technician_id": order["technician_id"],
        "customer_id": user["id"],
        "customer_name": user["name"],
        "quality": body.quality,
        "price": body.price,
        "timing": body.timing,
        "avg": round(avg, 1),
        "comment": body.comment or "",
        "created_at": now_utc().isoformat(),
    }
    await db.ratings.insert_one(doc)
    # Update technician aggregate
    tech = await db.users.find_one({"id": order["technician_id"]})
    count = (tech.get("rating_count") or 0) + 1
    old_avg = tech.get("rating_avg") or 0
    new_avg = ((old_avg * (count - 1)) + avg) / count
    await db.users.update_one(
        {"id": order["technician_id"]},
        {"$set": {"rating_avg": round(new_avg, 2), "rating_count": count}},
    )
    return sanitize_doc(doc)


# --------------------------------------------------------------------------- #
# Chat (REST + WebSocket)
# --------------------------------------------------------------------------- #
def make_room_id(a: str, b: str) -> str:
    return "_".join(sorted([a, b]))


@api_router.get("/chats")
async def list_chats(user=Depends(get_current_user)):
    # Get recent messages grouped by room
    pipeline = [
        {"$match": {"$or": [{"from_user_id": user["id"]}, {"to_user_id": user["id"]}]}},
        {"$sort": {"created_at": -1}},
        {"$group": {"_id": "$room_id", "last": {"$first": "$$ROOT"}}},
        {"$limit": 100},
    ]
    rooms = await db.chats.aggregate(pipeline).to_list(200)
    # Batch fetch other users to avoid N+1
    other_ids: List[str] = []
    for r in rooms:
        last = r["last"]
        oid = last["to_user_id"] if last["from_user_id"] == user["id"] else last["from_user_id"]
        other_ids.append(oid)
    users_list = await db.users.find({"id": {"$in": other_ids}}).to_list(len(other_ids) or 1)
    users_by_id = {u["id"]: u for u in users_list}
    out = []
    for r in rooms:
        last = r["last"]
        other_id = last["to_user_id"] if last["from_user_id"] == user["id"] else last["from_user_id"]
        other = users_by_id.get(other_id)
        if not other:
            continue
        out.append(
            {
                "room_id": r["_id"],
                "other_user": {
                    "id": other["id"],
                    "name": other["name"],
                    "avatar": other.get("avatar"),
                    "role": other["role"],
                },
                "last_message": {
                    "body": last.get("body"),
                    "image": bool(last.get("image")),
                    "location": last.get("location"),
                    "created_at": last.get("created_at"),
                    "from_me": last["from_user_id"] == user["id"],
                    "read": last.get("read", False),
                },
            }
        )
    out.sort(key=lambda x: x["last_message"]["created_at"] or "", reverse=True)
    return out


@api_router.get("/chats/{other_id}")
async def chat_history(other_id: str, user=Depends(get_current_user)):
    room_id = make_room_id(user["id"], other_id)
    msgs = await db.chats.find({"room_id": room_id}).sort("created_at", 1).to_list(1000)
    # Mark messages sent to me as read
    await db.chats.update_many(
        {"room_id": room_id, "to_user_id": user["id"], "read": {"$ne": True}},
        {"$set": {"read": True}},
    )
    other = await db.users.find_one({"id": other_id})
    return {
        "other_user": sanitize_user(other) if other else None,
        "messages": [sanitize_doc(m) for m in msgs],
    }


@api_router.post("/chats/send")
async def chat_send(body: ChatSendIn, user=Depends(get_current_user)):
    other = await db.users.find_one({"id": body.to_user_id})
    if not other:
        raise HTTPException(404, "المستخدم غير موجود")
    room_id = make_room_id(user["id"], body.to_user_id)
    doc = {
        "id": new_id(),
        "room_id": room_id,
        "from_user_id": user["id"],
        "from_user_name": user["name"],
        "to_user_id": body.to_user_id,
        "body": body.body,
        "image": body.image,
        "location": body.location,
        "read": False,
        "created_at": now_utc().isoformat(),
    }
    await db.chats.insert_one(doc)
    # Push to connected WS clients
    await ws_manager.send_to_user(body.to_user_id, {"type": "message", "data": sanitize_doc(doc)})
    await ws_manager.send_to_user(user["id"], {"type": "message", "data": sanitize_doc(doc)})
    return sanitize_doc(doc)


# --------------------------------------------------------------------------- #
# Receipts
# --------------------------------------------------------------------------- #
@api_router.post("/receipts")
async def create_receipt(body: ReceiptIn, user=Depends(get_current_user)):
    await require_role(user, ["technician"])
    order = await db.orders.find_one({"id": body.order_id, "technician_id": user["id"]})
    if not order:
        raise HTTPException(404, "الطلب غير موجود")
    doc = {
        "id": new_id(),
        "order_id": body.order_id,
        "technician_id": user["id"],
        "customer_id": order["customer_id"],
        "items": body.items,
        "total": body.total,
        "signature": body.signature,
        "created_at": now_utc().isoformat(),
    }
    await db.receipts.insert_one(doc)
    return sanitize_doc(doc)


@api_router.get("/receipts/order/{order_id}")
async def get_receipt(order_id: str, user=Depends(get_current_user)):
    order = await db.orders.find_one({"id": order_id})
    if not order:
        raise HTTPException(404, "الطلب غير موجود")
    if user["role"] not in ("admin",) and user["id"] not in (order["customer_id"], order["technician_id"]):
        raise HTTPException(403, "Forbidden")
    r = await db.receipts.find_one({"order_id": order_id})
    if not r:
        raise HTTPException(404, "لا يوجد وصل لهذا الطلب")
    return sanitize_doc(r)


# --------------------------------------------------------------------------- #
# Wallet (mock payments)
# --------------------------------------------------------------------------- #
@api_router.get("/wallet")
async def wallet(user=Depends(get_current_user)):
    await require_role(user, ["technician"])
    txs = await db.wallet_tx.find({"user_id": user["id"]}).sort("created_at", -1).to_list(200)
    return {
        "balance": user.get("wallet_balance", 0),
        "subscription_expires": user.get("subscription_expires"),
        "transactions": [sanitize_doc(t) for t in txs],
    }


@api_router.post("/wallet/topup")
async def wallet_topup(body: WalletTopupIn, user=Depends(get_current_user)):
    await require_role(user, ["technician"])
    # MOCKED payment — simulate success
    tx = {
        "id": new_id(),
        "user_id": user["id"],
        "amount": body.amount,
        "method": body.method,
        "status": "success",
        "note": "شحن محفظة (محاكاة دفع)",
        "created_at": now_utc().isoformat(),
    }
    await db.wallet_tx.insert_one(tx)
    await db.users.update_one(
        {"id": user["id"]},
        {"$inc": {"wallet_balance": body.amount}},
    )
    return sanitize_doc(tx)


@api_router.post("/wallet/renew")
async def wallet_renew(user=Depends(get_current_user)):
    """Renew subscription for 30 days — costs 25000 IQD from wallet."""
    await require_role(user, ["technician"])
    cost = 25000
    bal = user.get("wallet_balance", 0)
    if bal < cost:
        raise HTTPException(400, "رصيد المحفظة غير كافٍ. يرجى الشحن أولاً")
    current = user.get("subscription_expires")
    try:
        base = datetime.fromisoformat(current) if current else now_utc()
        if base < now_utc():
            base = now_utc()
    except Exception:
        base = now_utc()
    new_exp = (base + timedelta(days=30)).isoformat()
    await db.users.update_one(
        {"id": user["id"]},
        {"$inc": {"wallet_balance": -cost}, "$set": {"subscription_expires": new_exp}},
    )
    tx = {
        "id": new_id(),
        "user_id": user["id"],
        "amount": -cost,
        "method": "wallet",
        "status": "success",
        "note": "تجديد اشتراك شهري",
        "created_at": now_utc().isoformat(),
    }
    await db.wallet_tx.insert_one(tx)
    return {"subscription_expires": new_exp, "balance": bal - cost}


# --------------------------------------------------------------------------- #
# Admin
# --------------------------------------------------------------------------- #
@api_router.get("/admin/stats")
async def admin_stats(user=Depends(get_current_user)):
    await require_role(user, ["admin"])
    return {
        "total_customers": await db.users.count_documents({"role": "customer"}),
        "total_technicians": await db.users.count_documents({"role": "technician"}),
        "pending_technicians": await db.users.count_documents(
            {"role": "technician", "is_approved": False}
        ),
        "total_orders": await db.orders.count_documents({}),
        "total_categories": await db.categories.count_documents({}),
    }


@api_router.get("/admin/technicians")
async def admin_list_technicians(user=Depends(get_current_user)):
    await require_role(user, ["admin"])
    techs = await db.users.find({"role": "technician"}).sort("created_at", -1).to_list(1000)
    return [sanitize_user(t) for t in techs]


@api_router.post("/admin/technicians/{tech_id}/approve")
async def admin_approve(tech_id: str, user=Depends(get_current_user)):
    await require_role(user, ["admin"])
    await db.users.update_one({"id": tech_id}, {"$set": {"is_approved": True}})
    t = await db.users.find_one({"id": tech_id})
    return sanitize_user(t) if t else {"ok": True}


@api_router.post("/admin/technicians/{tech_id}/ban")
async def admin_ban(tech_id: str, user=Depends(get_current_user)):
    await require_role(user, ["admin"])
    await db.users.update_one({"id": tech_id}, {"$set": {"is_approved": False, "is_available": False}})
    return {"ok": True}


@api_router.post("/admin/technicians/{tech_id}/verify")
async def admin_verify(tech_id: str, user=Depends(get_current_user)):
    await require_role(user, ["admin"])
    await db.users.update_one({"id": tech_id}, {"$set": {"is_verified": True}})
    return {"ok": True}


@api_router.post("/admin/technicians/{tech_id}/unverify")
async def admin_unverify(tech_id: str, user=Depends(get_current_user)):
    await require_role(user, ["admin"])
    await db.users.update_one({"id": tech_id}, {"$set": {"is_verified": False}})
    return {"ok": True}


# --------------------------------------------------------------------------- #
# WebSocket manager
# --------------------------------------------------------------------------- #
class WSManager:
    def __init__(self) -> None:
        self.conns: Dict[str, List[WebSocket]] = {}
        self._lock = asyncio.Lock()

    async def connect(self, user_id: str, ws: WebSocket) -> None:
        await ws.accept()
        async with self._lock:
            self.conns.setdefault(user_id, []).append(ws)

    async def disconnect(self, user_id: str, ws: WebSocket) -> None:
        async with self._lock:
            lst = self.conns.get(user_id, [])
            if ws in lst:
                lst.remove(ws)
            if not lst and user_id in self.conns:
                del self.conns[user_id]

    async def send_to_user(self, user_id: str, payload: dict) -> None:
        async with self._lock:
            sockets = list(self.conns.get(user_id, []))
        dead: List[WebSocket] = []
        for ws in sockets:
            try:
                await ws.send_text(json.dumps(payload, default=str))
            except Exception:
                dead.append(ws)
        if dead:
            async with self._lock:
                lst = self.conns.get(user_id, [])
                for d in dead:
                    if d in lst:
                        lst.remove(d)


ws_manager = WSManager()


@app.websocket("/api/ws")
async def websocket_endpoint(ws: WebSocket, token: str = Query(...)):
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload["sub"]
    except Exception:
        await ws.close(code=status.WS_1008_POLICY_VIOLATION)
        return
    await ws_manager.connect(user_id, ws)
    try:
        while True:
            raw = await ws.receive_text()
            try:
                data = json.loads(raw)
            except Exception:
                continue
            if data.get("type") == "ping":
                await ws.send_text(json.dumps({"type": "pong"}))
    except WebSocketDisconnect:
        pass
    finally:
        await ws_manager.disconnect(user_id, ws)


# --------------------------------------------------------------------------- #
# Register & CORS
# --------------------------------------------------------------------------- #
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)
