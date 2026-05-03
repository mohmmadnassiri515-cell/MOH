from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import uuid
import bcrypt
import jwt
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Literal
from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response, Query
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr
import logging

# ---------- Setup ----------
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_ALGORITHM = "HS256"
JWT_SECRET = os.environ['JWT_SECRET']

app = FastAPI(title="Rawnaq Beauty API")
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


# ---------- Helpers ----------
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def create_access_token(user_id: str, email: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
        "type": "access",
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def create_refresh_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(days=30),
        "type": "refresh",
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def set_auth_cookies(response: Response, access_token: str, refresh_token: str):
    response.set_cookie(
        key="access_token", value=access_token, httponly=True,
        secure=False, samesite="lax", max_age=604800, path="/",
    )
    response.set_cookie(
        key="refresh_token", value=refresh_token, httponly=True,
        secure=False, samesite="lax", max_age=2592000, path="/",
    )


async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="غير مصرح")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="نوع توكن غير صالح")
        user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
        if not user:
            raise HTTPException(status_code=401, detail="المستخدم غير موجود")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="انتهت صلاحية التوكن")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="توكن غير صالح")


async def require_admin(user: dict = Depends(get_current_user)) -> dict:
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="مطلوب صلاحيات المسؤول")
    return user


# ---------- Models ----------
class RegisterReq(BaseModel):
    name: str
    email: EmailStr
    password: str = Field(min_length=6)


class LoginReq(BaseModel):
    email: EmailStr
    password: str


class Category(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    icon: str = ""
    image: str = ""
    order: int = 0


class CategoryCreate(BaseModel):
    name: str
    icon: Optional[str] = ""
    image: Optional[str] = ""
    order: Optional[int] = 0


class Product(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str = ""
    usage: str = ""
    brand: str = ""
    category_id: str
    images: List[str] = []
    price: float
    discount_price: Optional[float] = None
    stock: int = 0
    is_best_seller: bool = False
    is_new: bool = False
    is_rawnaq_exclusive: bool = False
    rating: float = 0.0
    reviews_count: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ProductCreate(BaseModel):
    name: str
    description: Optional[str] = ""
    usage: Optional[str] = ""
    brand: Optional[str] = ""
    category_id: str
    images: List[str] = []
    price: float
    discount_price: Optional[float] = None
    stock: int = 0
    is_best_seller: bool = False
    is_new: bool = False
    is_rawnaq_exclusive: bool = False


class Banner(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    subtitle: str = ""
    image: str
    link: str = ""
    active: bool = True


class BannerCreate(BaseModel):
    title: str
    subtitle: Optional[str] = ""
    image: str
    link: Optional[str] = ""
    active: bool = True


class Address(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    full_name: str
    phone: str
    governorate: str
    city: str
    landmark: str
    is_default: bool = False


class AddressCreate(BaseModel):
    full_name: str
    phone: str
    governorate: str
    city: str
    landmark: str
    is_default: bool = False


class CartItem(BaseModel):
    product_id: str
    quantity: int


class Coupon(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    code: str
    discount_type: Literal["percent", "fixed"] = "percent"
    discount_value: float
    min_order: float = 0.0
    max_uses: int = 0  # 0 = unlimited
    used_count: int = 0
    active: bool = True
    expires_at: Optional[datetime] = None


class CouponCreate(BaseModel):
    code: str
    discount_type: Literal["percent", "fixed"] = "percent"
    discount_value: float
    min_order: float = 0.0
    max_uses: int = 0
    active: bool = True
    expires_at: Optional[datetime] = None


class OrderItem(BaseModel):
    product_id: str
    name: str
    image: str
    price: float
    quantity: int


class Order(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    user_email: str
    items: List[OrderItem]
    subtotal: float
    discount: float = 0.0
    coupon_code: Optional[str] = None
    shipping: float = 0.0
    total: float
    address: dict
    status: Literal["pending", "processing", "shipping", "delivered", "cancelled"] = "pending"
    payment_method: Literal["cod"] = "cod"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class CheckoutReq(BaseModel):
    items: List[CartItem]
    address_id: str
    coupon_code: Optional[str] = None


class Review(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    product_id: str
    user_id: str
    user_name: str
    rating: int
    comment: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ReviewCreate(BaseModel):
    product_id: str
    rating: int = Field(ge=1, le=5)
    comment: str


# ---------- Auth Endpoints ----------
@api.post("/auth/register")
async def register(req: RegisterReq, response: Response):
    email = req.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="البريد الإلكتروني مسجل مسبقاً")
    user_id = str(uuid.uuid4())
    doc = {
        "id": user_id,
        "name": req.name,
        "email": email,
        "password_hash": hash_password(req.password),
        "role": "user",
        "wallet_balance": 0.0,
        "loyalty_points": 0,
        "wishlist": [],
        "created_at": datetime.now(timezone.utc),
    }
    await db.users.insert_one(doc)
    access = create_access_token(user_id, email, "user")
    refresh = create_refresh_token(user_id)
    set_auth_cookies(response, access, refresh)
    return {
        "access_token": access,
        "user": {k: v for k, v in doc.items() if k not in ("password_hash", "_id")},
    }


@api.post("/auth/login")
async def login(req: LoginReq, response: Response):
    email = req.email.lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(req.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="بيانات الدخول غير صحيحة")
    access = create_access_token(user["id"], email, user["role"])
    refresh = create_refresh_token(user["id"])
    set_auth_cookies(response, access, refresh)
    user.pop("password_hash", None)
    user.pop("_id", None)
    return {"access_token": access, "user": user}


@api.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    return {"success": True}


@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return user


@api.post("/auth/refresh")
async def refresh_token_endpoint(request: Request, response: Response):
    rt = request.cookies.get("refresh_token")
    if not rt:
        raise HTTPException(status_code=401, detail="لا يوجد توكن تحديث")
    try:
        payload = jwt.decode(rt, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="نوع توكن غير صالح")
        user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
        if not user:
            raise HTTPException(status_code=401, detail="المستخدم غير موجود")
        access = create_access_token(user["id"], user["email"], user["role"])
        response.set_cookie("access_token", access, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
        return {"access_token": access}
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="توكن غير صالح")


# ---------- Categories ----------
@api.get("/categories")
async def list_categories():
    cats = await db.categories.find({}, {"_id": 0}).sort("order", 1).to_list(200)
    return cats


@api.post("/admin/categories")
async def admin_create_category(body: CategoryCreate, _: dict = Depends(require_admin)):
    cat = Category(**body.dict())
    await db.categories.insert_one(cat.dict())
    return cat


@api.put("/admin/categories/{cat_id}")
async def admin_update_category(cat_id: str, body: CategoryCreate, _: dict = Depends(require_admin)):
    await db.categories.update_one({"id": cat_id}, {"$set": body.dict()})
    return {"success": True}


@api.delete("/admin/categories/{cat_id}")
async def admin_delete_category(cat_id: str, _: dict = Depends(require_admin)):
    await db.categories.delete_one({"id": cat_id})
    return {"success": True}


# ---------- Products ----------
@api.get("/products")
async def list_products(
    category_id: Optional[str] = None,
    search: Optional[str] = None,
    best_sellers: Optional[bool] = None,
    new_arrivals: Optional[bool] = None,
    sort: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    limit: int = 100,
):
    q = {}
    if category_id:
        q["category_id"] = category_id
    if search:
        q["name"] = {"$regex": search, "$options": "i"}
    if best_sellers:
        q["is_best_seller"] = True
    if new_arrivals:
        q["is_new"] = True
    if min_price is not None or max_price is not None:
        price_q = {}
        if min_price is not None:
            price_q["$gte"] = min_price
        if max_price is not None:
            price_q["$lte"] = max_price
        q["price"] = price_q

    cursor = db.products.find(q, {"_id": 0})
    if sort == "price_asc":
        cursor = cursor.sort("price", 1)
    elif sort == "price_desc":
        cursor = cursor.sort("price", -1)
    elif sort == "newest":
        cursor = cursor.sort("created_at", -1)
    else:
        cursor = cursor.sort("created_at", -1)
    return await cursor.to_list(limit)


@api.get("/products/{product_id}")
async def get_product(product_id: str):
    p = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not p:
        raise HTTPException(status_code=404, detail="المنتج غير موجود")
    return p


@api.post("/admin/products")
async def admin_create_product(body: ProductCreate, _: dict = Depends(require_admin)):
    p = Product(**body.dict())
    doc = p.dict()
    await db.products.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.put("/admin/products/{product_id}")
async def admin_update_product(product_id: str, body: ProductCreate, _: dict = Depends(require_admin)):
    await db.products.update_one({"id": product_id}, {"$set": body.dict()})
    return {"success": True}


@api.delete("/admin/products/{product_id}")
async def admin_delete_product(product_id: str, _: dict = Depends(require_admin)):
    await db.products.delete_one({"id": product_id})
    return {"success": True}


# ---------- Banners ----------
@api.get("/banners")
async def list_banners():
    banners = await db.banners.find({"active": True}, {"_id": 0}).to_list(20)
    return banners


@api.post("/admin/banners")
async def admin_create_banner(body: BannerCreate, _: dict = Depends(require_admin)):
    b = Banner(**body.dict())
    await db.banners.insert_one(b.dict())
    return b


@api.delete("/admin/banners/{banner_id}")
async def admin_delete_banner(banner_id: str, _: dict = Depends(require_admin)):
    await db.banners.delete_one({"id": banner_id})
    return {"success": True}


# ---------- Reviews ----------
@api.get("/products/{product_id}/reviews")
async def list_reviews(product_id: str):
    revs = await db.reviews.find({"product_id": product_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return revs


@api.post("/reviews")
async def add_review(body: ReviewCreate, user: dict = Depends(get_current_user)):
    r = Review(
        product_id=body.product_id,
        user_id=user["id"],
        user_name=user.get("name", "عميل"),
        rating=body.rating,
        comment=body.comment,
    )
    await db.reviews.insert_one(r.dict())
    # Update product rating summary
    all_revs = await db.reviews.find({"product_id": body.product_id}).to_list(1000)
    if all_revs:
        avg = sum(x["rating"] for x in all_revs) / len(all_revs)
        await db.products.update_one(
            {"id": body.product_id},
            {"$set": {"rating": round(avg, 1), "reviews_count": len(all_revs)}},
        )
    return r


# ---------- Wishlist ----------
@api.get("/wishlist")
async def get_wishlist(user: dict = Depends(get_current_user)):
    ids = user.get("wishlist", [])
    if not ids:
        return []
    prods = await db.products.find({"id": {"$in": ids}}, {"_id": 0}).to_list(500)
    return prods


@api.post("/wishlist/{product_id}")
async def add_to_wishlist(product_id: str, user: dict = Depends(get_current_user)):
    await db.users.update_one({"id": user["id"]}, {"$addToSet": {"wishlist": product_id}})
    return {"success": True}


@api.delete("/wishlist/{product_id}")
async def remove_from_wishlist(product_id: str, user: dict = Depends(get_current_user)):
    await db.users.update_one({"id": user["id"]}, {"$pull": {"wishlist": product_id}})
    return {"success": True}


# ---------- Addresses ----------
@api.get("/addresses")
async def list_addresses(user: dict = Depends(get_current_user)):
    addrs = await db.addresses.find({"user_id": user["id"]}, {"_id": 0}).to_list(50)
    return addrs


@api.post("/addresses")
async def create_address(body: AddressCreate, user: dict = Depends(get_current_user)):
    if body.is_default:
        await db.addresses.update_many({"user_id": user["id"]}, {"$set": {"is_default": False}})
    a = Address(user_id=user["id"], **body.dict())
    await db.addresses.insert_one(a.dict())
    return a


@api.delete("/addresses/{addr_id}")
async def delete_address(addr_id: str, user: dict = Depends(get_current_user)):
    await db.addresses.delete_one({"id": addr_id, "user_id": user["id"]})
    return {"success": True}


# ---------- Coupons ----------
@api.post("/coupons/validate")
async def validate_coupon(data: dict, user: dict = Depends(get_current_user)):
    code = (data.get("code") or "").upper().strip()
    subtotal = float(data.get("subtotal", 0))
    c = await db.coupons.find_one({"code": code, "active": True}, {"_id": 0})
    if not c:
        raise HTTPException(status_code=404, detail="كوبون غير موجود")
    if c.get("expires_at") and datetime.fromisoformat(str(c["expires_at"])) < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="انتهت صلاحية الكوبون")
    if c.get("max_uses", 0) and c.get("used_count", 0) >= c["max_uses"]:
        raise HTTPException(status_code=400, detail="استُنفذ حد استخدام الكوبون")
    if subtotal < c.get("min_order", 0):
        raise HTTPException(status_code=400, detail=f"الحد الأدنى للطلب {c['min_order']}")
    if c["discount_type"] == "percent":
        discount = subtotal * (c["discount_value"] / 100)
    else:
        discount = c["discount_value"]
    return {"code": c["code"], "discount": round(discount, 2), "discount_type": c["discount_type"], "discount_value": c["discount_value"]}


@api.get("/admin/coupons")
async def admin_list_coupons(_: dict = Depends(require_admin)):
    return await db.coupons.find({}, {"_id": 0}).to_list(500)


@api.post("/admin/coupons")
async def admin_create_coupon(body: CouponCreate, _: dict = Depends(require_admin)):
    c = Coupon(**body.dict())
    c.code = c.code.upper()
    await db.coupons.insert_one(c.dict())
    return c


@api.delete("/admin/coupons/{coupon_id}")
async def admin_delete_coupon(coupon_id: str, _: dict = Depends(require_admin)):
    await db.coupons.delete_one({"id": coupon_id})
    return {"success": True}


# ---------- Orders ----------
@api.post("/orders/checkout")
async def checkout(body: CheckoutReq, user: dict = Depends(get_current_user)):
    # Fetch address
    addr = await db.addresses.find_one({"id": body.address_id, "user_id": user["id"]}, {"_id": 0})
    if not addr:
        raise HTTPException(status_code=400, detail="العنوان غير موجود")
    # Fetch products
    order_items = []
    subtotal = 0.0
    for item in body.items:
        p = await db.products.find_one({"id": item.product_id}, {"_id": 0})
        if not p:
            raise HTTPException(status_code=400, detail=f"منتج غير موجود: {item.product_id}")
        price = p.get("discount_price") or p["price"]
        order_items.append(OrderItem(
            product_id=p["id"], name=p["name"],
            image=p["images"][0] if p.get("images") else "",
            price=price, quantity=item.quantity,
        ))
        subtotal += price * item.quantity
    # Coupon
    discount = 0.0
    coupon_used = None
    if body.coupon_code:
        c = await db.coupons.find_one({"code": body.coupon_code.upper().strip(), "active": True})
        if c and subtotal >= c.get("min_order", 0):
            if c["discount_type"] == "percent":
                discount = subtotal * (c["discount_value"] / 100)
            else:
                discount = c["discount_value"]
            coupon_used = c["code"]
            await db.coupons.update_one({"id": c["id"]}, {"$inc": {"used_count": 1}})
    shipping = 5.0 if subtotal < 50 else 0.0
    total = max(0, subtotal - discount + shipping)
    order = Order(
        user_id=user["id"], user_email=user["email"],
        items=order_items, subtotal=round(subtotal, 2),
        discount=round(discount, 2), coupon_code=coupon_used,
        shipping=shipping, total=round(total, 2),
        address=addr,
    )
    doc = order.dict()
    await db.orders.insert_one(doc)
    doc.pop("_id", None)
    # Loyalty points: 1 point per $10
    points = int(total / 10)
    if points > 0:
        await db.users.update_one({"id": user["id"]}, {"$inc": {"loyalty_points": points}})
    return doc


@api.get("/orders")
async def list_my_orders(user: dict = Depends(get_current_user)):
    return await db.orders.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(200)


@api.get("/orders/{order_id}")
async def get_order(order_id: str, user: dict = Depends(get_current_user)):
    q = {"id": order_id}
    if user.get("role") != "admin":
        q["user_id"] = user["id"]
    o = await db.orders.find_one(q, {"_id": 0})
    if not o:
        raise HTTPException(status_code=404, detail="الطلب غير موجود")
    return o


# ---------- Admin Management ----------
@api.get("/admin/orders")
async def admin_list_orders(_: dict = Depends(require_admin), status: Optional[str] = None):
    q = {}
    if status:
        q["status"] = status
    return await db.orders.find(q, {"_id": 0}).sort("created_at", -1).to_list(500)


@api.put("/admin/orders/{order_id}/status")
async def admin_update_order_status(order_id: str, data: dict, _: dict = Depends(require_admin)):
    status = data.get("status")
    if status not in ["pending", "processing", "shipping", "delivered", "cancelled"]:
        raise HTTPException(status_code=400, detail="حالة غير صالحة")
    await db.orders.update_one({"id": order_id}, {"$set": {"status": status}})
    return {"success": True}


@api.get("/admin/customers")
async def admin_list_customers(_: dict = Depends(require_admin)):
    users = await db.users.find({"role": "user"}, {"_id": 0, "password_hash": 0}).to_list(1000)
    return users


@api.put("/admin/customers/{user_id}/wallet")
async def admin_adjust_wallet(user_id: str, data: dict, _: dict = Depends(require_admin)):
    delta = float(data.get("amount", 0))
    await db.users.update_one({"id": user_id}, {"$inc": {"wallet_balance": delta}})
    return {"success": True}


@api.get("/admin/dashboard")
async def admin_dashboard(_: dict = Depends(require_admin)):
    total_sales_cursor = db.orders.aggregate([
        {"$match": {"status": {"$ne": "cancelled"}}},
        {"$group": {"_id": None, "total": {"$sum": "$total"}}},
    ])
    total_sales = 0
    async for d in total_sales_cursor:
        total_sales = d.get("total", 0)
    pending = await db.orders.count_documents({"status": "pending"})
    total_orders = await db.orders.count_documents({})
    total_users = await db.users.count_documents({"role": "user"})
    total_products = await db.products.count_documents({})
    recent_orders = await db.orders.find({}, {"_id": 0}).sort("created_at", -1).limit(5).to_list(5)
    return {
        "total_sales": round(total_sales, 2),
        "pending_orders": pending,
        "total_orders": total_orders,
        "total_users": total_users,
        "total_products": total_products,
        "recent_orders": recent_orders,
    }


# ---------- Seed Data ----------
async def seed_data():
    # Indexes
    await db.users.create_index("email", unique=True)
    await db.products.create_index("category_id")

    # Admin
    admin_email = os.environ["ADMIN_EMAIL"]
    admin_password = os.environ["ADMIN_PASSWORD"]
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "name": "مدير رونق",
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "role": "admin",
            "wallet_balance": 0.0,
            "loyalty_points": 0,
            "wishlist": [],
            "created_at": datetime.now(timezone.utc),
        })
        logger.info(f"Seeded admin: {admin_email}")
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one({"email": admin_email}, {"$set": {"password_hash": hash_password(admin_password)}})

    # Seed categories
    if await db.categories.count_documents({}) == 0:
        cats = [
            {"id": str(uuid.uuid4()), "name": "مكياج", "icon": "brush", "image": "https://images.unsplash.com/photo-1770981667079-d59bbacc0739?w=400", "order": 1},
            {"id": str(uuid.uuid4()), "name": "عناية بالبشرة", "icon": "heart", "image": "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=400", "order": 2},
            {"id": str(uuid.uuid4()), "name": "عطور", "icon": "sparkles", "image": "https://images.unsplash.com/photo-1773527142304-58116364b8a1?w=400", "order": 3},
            {"id": str(uuid.uuid4()), "name": "أدوات التجميل", "icon": "cut", "image": "https://images.unsplash.com/photo-1522338242992-e1a54906a8da?w=400", "order": 4},
        ]
        await db.categories.insert_many(cats)
        logger.info("Seeded categories")

        # Seed products
        cats_by_name = {c["name"]: c["id"] for c in cats}
        products = [
            {
                "name": "أحمر شفاه فاخر - روبي",
                "description": "أحمر شفاه مات طويل الثبات بلون الياقوت الأحمر الساحر. تركيبة مرطبة وغنية بالفيتامينات.",
                "usage": "ضعي طبقة رقيقة على الشفاه، يمكن تطبيق طبقة ثانية للحصول على لون أكثر كثافة.",
                "brand": "رونق",
                "category_id": cats_by_name["مكياج"],
                "images": ["https://images.unsplash.com/photo-1770981667051-e2ad2a1c149d?w=800", "https://images.unsplash.com/photo-1770981667079-d59bbacc0739?w=800"],
                "price": 45.0, "discount_price": 35.0, "stock": 50,
                "is_best_seller": True, "is_new": False, "is_rawnaq_exclusive": True,
            },
            {
                "name": "بالت ظلال العيون الذهبية",
                "description": "12 لون من ظلال العيون بدرجات ذهبية وترابية فخمة. تركيبة ناعمة وقابلة للمزج.",
                "usage": "استخدمي فرشاة ناعمة لتطبيق الظلال على الجفون.",
                "brand": "رونق",
                "category_id": cats_by_name["مكياج"],
                "images": ["https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=800"],
                "price": 85.0, "stock": 30,
                "is_best_seller": True, "is_new": True, "is_rawnaq_exclusive": True,
            },
            {
                "name": "كريم الترطيب الذهبي",
                "description": "كريم يومي غني بالكولاجين وخلاصة الذهب لترطيب عميق وإشراقة طبيعية.",
                "usage": "استخدمي صباحاً ومساءً على بشرة نظيفة.",
                "brand": "رونق",
                "category_id": cats_by_name["عناية بالبشرة"],
                "images": ["https://images.unsplash.com/photo-1556228720-195a672e8a03?w=800"],
                "price": 65.0, "discount_price": 55.0, "stock": 40,
                "is_best_seller": False, "is_new": True,
            },
            {
                "name": "سيروم فيتامين C",
                "description": "سيروم مركز بفيتامين C لتفتيح البشرة وتقليل البقع الداكنة.",
                "usage": "ضعي 3-4 قطرات على البشرة قبل الكريم المرطب.",
                "brand": "رونق",
                "category_id": cats_by_name["عناية بالبشرة"],
                "images": ["https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=800"],
                "price": 75.0, "stock": 25,
                "is_best_seller": True, "is_new": False,
            },
            {
                "name": "عطر زهرة اللوتس الفاخر",
                "description": "عطر أنثوي راقي بروائح اللوتس والفانيليا والمسك الأبيض. 100 مل.",
                "usage": "ترش على نقاط النبض للحصول على ثبات طويل.",
                "brand": "رونق",
                "category_id": cats_by_name["عطور"],
                "images": ["https://images.unsplash.com/photo-1773527142304-58116364b8a1?w=800", "https://images.unsplash.com/photo-1774682061055-3bfe402e5a12?w=800"],
                "price": 180.0, "discount_price": 150.0, "stock": 20,
                "is_best_seller": True, "is_new": True, "is_rawnaq_exclusive": True,
            },
            {
                "name": "عطر الورد الدمشقي",
                "description": "عطر بروائح الورد الدمشقي الأصيل، يمنحك أنوثة وفخامة. 75 مل.",
                "usage": "ترش على الملابس والشعر.",
                "brand": "رونق",
                "category_id": cats_by_name["عطور"],
                "images": ["https://images.unsplash.com/photo-1774682061055-3bfe402e5a12?w=800"],
                "price": 220.0, "stock": 15,
                "is_best_seller": False, "is_new": True,
            },
            {
                "name": "فرشاة مكياج احترافية - طقم 12",
                "description": "طقم فرش مكياج احترافية بمقابض ذهبية وشعيرات ناعمة.",
                "usage": "استخدمي الفرشاة المناسبة لكل منتج مكياج.",
                "brand": "رونق",
                "category_id": cats_by_name["أدوات التجميل"],
                "images": ["https://images.unsplash.com/photo-1522338242992-e1a54906a8da?w=800"],
                "price": 95.0, "discount_price": 79.0, "stock": 35,
                "is_best_seller": True, "is_new": False,
            },
            {
                "name": "مرآة مكياج مضيئة",
                "description": "مرآة مكياج بإضاءة LED قابلة للتعديل وتكبير 5 أضعاف.",
                "usage": "اشحني المرآة قبل الاستخدام الأول.",
                "brand": "رونق",
                "category_id": cats_by_name["أدوات التجميل"],
                "images": ["https://images.unsplash.com/photo-1616683693504-3ea7e9ad6fec?w=800"],
                "price": 120.0, "stock": 10,
                "is_new": True,
            },
        ]
        for p in products:
            prod = Product(**p)
            await db.products.insert_one(prod.dict())
        logger.info("Seeded products")

    # Seed banners
    if await db.banners.count_documents({}) == 0:
        banners = [
            {"id": str(uuid.uuid4()), "title": "تخفيضات الصيف", "subtitle": "خصم حتى 50% على جميع منتجات المكياج", "image": "https://images.unsplash.com/photo-1640164692456-b8501f1b1937?w=1200", "link": "", "active": True},
            {"id": str(uuid.uuid4()), "title": "مجموعة العطور الجديدة", "subtitle": "اكتشفي عطورنا الفاخرة الحصرية", "image": "https://images.unsplash.com/photo-1773527142304-58116364b8a1?w=1200", "link": "", "active": True},
            {"id": str(uuid.uuid4()), "title": "رونق الحصرية", "subtitle": "منتجات حصرية لعميلاتنا المميزات", "image": "https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=1200", "link": "", "active": True},
        ]
        await db.banners.insert_many(banners)
        logger.info("Seeded banners")

    # Seed coupons
    if await db.coupons.count_documents({}) == 0:
        await db.coupons.insert_many([
            {"id": str(uuid.uuid4()), "code": "RAWNAQ10", "discount_type": "percent", "discount_value": 10.0, "min_order": 0, "max_uses": 0, "used_count": 0, "active": True, "expires_at": None},
            {"id": str(uuid.uuid4()), "code": "WELCOME20", "discount_type": "percent", "discount_value": 20.0, "min_order": 100, "max_uses": 100, "used_count": 0, "active": True, "expires_at": None},
        ])
        logger.info("Seeded coupons")


@app.on_event("startup")
async def on_startup():
    await seed_data()


@app.on_event("shutdown")
async def on_shutdown():
    client.close()


@api.get("/")
async def root():
    return {"message": "Rawnaq Beauty API", "version": "1.0"}


app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)
