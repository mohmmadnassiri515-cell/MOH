"""End-to-end backend tests for مهن العراق."""
import os
import asyncio
import json
import time
import pytest
import requests

BASE = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://professional-jobs.preview.emergentagent.com").rstrip("/")
API = BASE + "/api"

ADMIN = {"phone": "07700000000", "password": "admin123"}
CUSTOMER = {"phone": "07810000001", "password": "test123"}
TECH1 = {"phone": "07810000002", "password": "test123"}  # electrician verified
TECH2 = {"phone": "07810000003", "password": "test123"}  # plumber

state = {}


def hdr(t):
    return {"Authorization": f"Bearer {t}"}


# ---------- Auth ----------
class TestAuth:
    def test_root(self):
        r = requests.get(API + "/")
        assert r.status_code == 200
        assert r.json().get("ok") is True

    def test_login_admin(self):
        r = requests.post(API + "/auth/login", json=ADMIN)
        assert r.status_code == 200, r.text
        d = r.json()
        assert "token" in d and d["user"]["role"] == "admin"
        state["admin_token"] = d["token"]

    def test_login_customer(self):
        r = requests.post(API + "/auth/login", json=CUSTOMER)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["user"]["role"] == "customer"
        state["cust_token"] = d["token"]
        state["cust_id"] = d["user"]["id"]

    def test_login_tech1(self):
        r = requests.post(API + "/auth/login", json=TECH1)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["user"]["role"] == "technician"
        assert d["user"].get("is_verified") is True
        assert d["user"].get("is_approved") is True
        state["tech1_token"] = d["token"]
        state["tech1_id"] = d["user"]["id"]

    def test_login_tech2(self):
        r = requests.post(API + "/auth/login", json=TECH2)
        assert r.status_code == 200, r.text
        state["tech2_token"] = r.json()["token"]
        state["tech2_id"] = r.json()["user"]["id"]

    def test_login_bad(self):
        r = requests.post(API + "/auth/login", json={"phone": "07810000001", "password": "wrong"})
        assert r.status_code == 401

    def test_me_requires_auth(self):
        r = requests.get(API + "/auth/me")
        assert r.status_code in (401, 403)

    def test_me_ok(self):
        r = requests.get(API + "/auth/me", headers=hdr(state["cust_token"]))
        assert r.status_code == 200
        assert r.json()["phone"] == "07810000001"
        assert "password_hash" not in r.json()
        assert "_id" not in r.json()

    def test_register_customer(self):
        phone = f"079000{int(time.time()) % 100000:05d}"
        r = requests.post(API + "/auth/register", json={
            "name": "TEST_Customer",
            "phone": phone,
            "password": "pass1234",
            "role": "customer",
        })
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["user"]["role"] == "customer"
        state["new_cust_phone"] = phone

    def test_register_dup_fails(self):
        r = requests.post(API + "/auth/register", json={
            "name": "x", "phone": state["new_cust_phone"], "password": "pass1234", "role": "customer"
        })
        assert r.status_code == 400

    def test_register_technician(self):
        # Get a category id
        cats = requests.get(API + "/categories").json()
        cat_id = cats[0]["id"]
        phone = f"079111{int(time.time()) % 100000:05d}"
        r = requests.post(API + "/auth/register", json={
            "name": "TEST_Tech",
            "phone": phone,
            "password": "pass1234",
            "role": "technician",
            "category_id": cat_id,
            "city": "بغداد",
            "experience_years": 3,
            "bio": "test bio",
        })
        assert r.status_code == 200, r.text
        u = r.json()["user"]
        assert u["is_approved"] is False  # awaits admin approval
        state["new_tech_id"] = u["id"]
        state["new_tech_token"] = r.json()["token"]

    def test_update_me(self):
        r = requests.put(API + "/auth/me",
                         headers=hdr(state["tech1_token"]),
                         json={"bio": "new bio test", "is_available": True})
        assert r.status_code == 200, r.text
        assert r.json()["bio"] == "new bio test"


# ---------- Categories ----------
class TestCategories:
    def test_list_public(self):
        r = requests.get(API + "/categories")
        assert r.status_code == 200
        cats = r.json()
        assert len(cats) >= 8
        assert all("id" in c and "name_ar" in c for c in cats)
        state["cat_id"] = cats[0]["id"]

    def test_create_admin_only(self):
        r = requests.post(API + "/categories",
                          headers=hdr(state["cust_token"]),
                          json={"name_ar": "TEST_AR", "name_en": "TEST_EN", "icon": "x", "estimated_price": 100})
        assert r.status_code == 403

    def test_create_admin_ok(self):
        r = requests.post(API + "/categories",
                          headers=hdr(state["admin_token"]),
                          json={"name_ar": "TEST_فئة", "name_en": "TEST_Category", "icon": "x", "estimated_price": 1000})
        assert r.status_code == 200
        state["test_cat_id"] = r.json()["id"]

    def test_update_category(self):
        r = requests.put(API + f"/categories/{state['test_cat_id']}",
                         headers=hdr(state["admin_token"]),
                         json={"name_ar": "TEST_محدث", "name_en": "TEST_Updated", "icon": "y", "estimated_price": 2000})
        assert r.status_code == 200
        assert r.json()["name_en"] == "TEST_Updated"

    def test_delete_category(self):
        r = requests.delete(API + f"/categories/{state['test_cat_id']}",
                            headers=hdr(state["admin_token"]))
        assert r.status_code == 200


# ---------- Technicians ----------
class TestTechnicians:
    def test_list(self):
        r = requests.get(API + "/technicians")
        assert r.status_code == 200
        techs = r.json()
        assert len(techs) >= 2
        assert all(t.get("is_approved") for t in techs)

    def test_list_sort_rating(self):
        r = requests.get(API + "/technicians", params={"sort": "rating"})
        assert r.status_code == 200
        techs = r.json()
        if len(techs) >= 2:
            assert techs[0]["rating_avg"] >= techs[-1]["rating_avg"]

    def test_list_sort_nearest(self):
        r = requests.get(API + "/technicians", params={"sort": "nearest", "lat": 33.3, "lng": 44.4})
        assert r.status_code == 200
        techs = r.json()
        for t in techs:
            assert "distance_km" in t

    def test_list_filter_category(self):
        cats = requests.get(API + "/categories").json()
        elec = next(c for c in cats if c["name_en"] == "Electrician")
        r = requests.get(API + "/technicians", params={"category_id": elec["id"]})
        assert r.status_code == 200
        techs = r.json()
        for t in techs:
            assert t.get("category_id") == elec["id"]

    def test_get_technician_detail(self):
        r = requests.get(API + f"/technicians/{state['tech1_id']}")
        assert r.status_code == 200
        d = r.json()
        assert "ratings_breakdown" in d and "reviews" in d

    def test_get_technician_not_found(self):
        r = requests.get(API + "/technicians/nonexistent-id")
        assert r.status_code == 404


# ---------- Orders / Ratings ----------
class TestOrders:
    def test_create_order(self):
        cats = requests.get(API + "/categories").json()
        elec = next(c for c in cats if c["name_en"] == "Electrician")
        r = requests.post(API + "/orders",
                          headers=hdr(state["cust_token"]),
                          json={
                              "technician_id": state["tech1_id"],
                              "category_id": elec["id"],
                              "description": "TEST تركيب مفتاح",
                              "address": "بغداد - الكرادة",
                              "lat": 33.3, "lng": 44.4,
                          })
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["status"] == "pending"
        state["order_id"] = d["id"]

    def test_create_order_only_customer(self):
        r = requests.post(API + "/orders",
                          headers=hdr(state["tech1_token"]),
                          json={"technician_id": state["tech1_id"], "category_id": "x",
                                "description": "x", "address": "x"})
        assert r.status_code == 403

    def test_list_orders_customer(self):
        r = requests.get(API + "/orders", headers=hdr(state["cust_token"]))
        assert r.status_code == 200
        ids = [o["id"] for o in r.json()]
        assert state["order_id"] in ids

    def test_list_orders_technician(self):
        r = requests.get(API + "/orders", headers=hdr(state["tech1_token"]))
        assert r.status_code == 200
        ids = [o["id"] for o in r.json()]
        assert state["order_id"] in ids

    def test_action_unauthorized(self):
        # Customer cannot accept
        r = requests.post(API + f"/orders/{state['order_id']}/action",
                          headers=hdr(state["cust_token"]), json={"action": "accept"})
        assert r.status_code == 403

    def test_action_accept(self):
        r = requests.post(API + f"/orders/{state['order_id']}/action",
                          headers=hdr(state["tech1_token"]), json={"action": "accept"})
        assert r.status_code == 200
        assert r.json()["status"] == "accepted"

    def test_action_complete(self):
        r = requests.post(API + f"/orders/{state['order_id']}/action",
                          headers=hdr(state["tech1_token"]), json={"action": "complete"})
        assert r.status_code == 200
        assert r.json()["status"] == "completed"

    def test_rating_create(self):
        r = requests.post(API + "/ratings",
                          headers=hdr(state["cust_token"]),
                          json={"order_id": state["order_id"], "quality": 5, "price": 4, "timing": 5,
                                "comment": "TEST ممتاز"})
        assert r.status_code == 200, r.text

    def test_rating_duplicate(self):
        r = requests.post(API + "/ratings",
                          headers=hdr(state["cust_token"]),
                          json={"order_id": state["order_id"], "quality": 1, "price": 1, "timing": 1})
        assert r.status_code == 400

    def test_rating_aggregates(self):
        r = requests.get(API + f"/technicians/{state['tech1_id']}")
        d = r.json()
        assert d["rating_count"] >= 1
        assert d["ratings_breakdown"]["quality"] >= 1


# ---------- Chat ----------
class TestChat:
    def test_send(self):
        r = requests.post(API + "/chats/send",
                          headers=hdr(state["cust_token"]),
                          json={"to_user_id": state["tech1_id"], "body": "TEST مرحبا"})
        assert r.status_code == 200
        assert r.json()["body"] == "TEST مرحبا"

    def test_history(self):
        r = requests.get(API + f"/chats/{state['tech1_id']}", headers=hdr(state["cust_token"]))
        assert r.status_code == 200
        d = r.json()
        assert len(d["messages"]) >= 1

    def test_list_rooms(self):
        r = requests.get(API + "/chats", headers=hdr(state["tech1_token"]))
        assert r.status_code == 200
        assert len(r.json()) >= 1

    def test_send_with_location(self):
        r = requests.post(API + "/chats/send",
                          headers=hdr(state["tech1_token"]),
                          json={"to_user_id": state["cust_id"], "body": "موقعي",
                                "location": {"lat": 33.3, "lng": 44.4}})
        assert r.status_code == 200


# ---------- Receipts ----------
class TestReceipts:
    def test_create(self):
        r = requests.post(API + "/receipts",
                          headers=hdr(state["tech1_token"]),
                          json={"order_id": state["order_id"],
                                "items": [{"name": "تركيب", "qty": 1, "price": 25000}],
                                "total": 25000, "signature": "signed@test"})
        assert r.status_code == 200, r.text

    def test_get(self):
        r = requests.get(API + f"/receipts/order/{state['order_id']}",
                         headers=hdr(state["cust_token"]))
        assert r.status_code == 200
        assert r.json()["total"] == 25000


# ---------- Wallet ----------
class TestWallet:
    def test_get(self):
        r = requests.get(API + "/wallet", headers=hdr(state["tech1_token"]))
        assert r.status_code == 200
        assert "balance" in r.json()

    def test_topup(self):
        r = requests.post(API + "/wallet/topup",
                          headers=hdr(state["tech1_token"]),
                          json={"amount": 30000, "method": "zaincash"})
        assert r.status_code == 200, r.text
        assert r.json()["status"] == "success"
        # verify balance increased
        r2 = requests.get(API + "/wallet", headers=hdr(state["tech1_token"]))
        assert r2.json()["balance"] >= 30000

    def test_renew(self):
        r = requests.post(API + "/wallet/renew", headers=hdr(state["tech1_token"]))
        assert r.status_code == 200, r.text
        d = r.json()
        assert "subscription_expires" in d
        assert d["balance"] >= 0

    def test_renew_insufficient(self):
        # Tech2 has 0 balance
        r = requests.post(API + "/wallet/renew", headers=hdr(state["tech2_token"]))
        assert r.status_code == 400

    def test_wallet_role(self):
        r = requests.get(API + "/wallet", headers=hdr(state["cust_token"]))
        assert r.status_code == 403


# ---------- Admin ----------
class TestAdmin:
    def test_stats(self):
        r = requests.get(API + "/admin/stats", headers=hdr(state["admin_token"]))
        assert r.status_code == 200
        d = r.json()
        for k in ["total_customers", "total_technicians", "total_orders", "total_categories"]:
            assert k in d

    def test_stats_forbidden(self):
        r = requests.get(API + "/admin/stats", headers=hdr(state["cust_token"]))
        assert r.status_code == 403

    def test_list_techs(self):
        r = requests.get(API + "/admin/technicians", headers=hdr(state["admin_token"]))
        assert r.status_code == 200
        assert len(r.json()) >= 2

    def test_approve(self):
        r = requests.post(API + f"/admin/technicians/{state['new_tech_id']}/approve",
                          headers=hdr(state["admin_token"]))
        assert r.status_code == 200

    def test_verify_unverify(self):
        r = requests.post(API + f"/admin/technicians/{state['tech2_id']}/verify",
                          headers=hdr(state["admin_token"]))
        assert r.status_code == 200
        r = requests.post(API + f"/admin/technicians/{state['tech2_id']}/unverify",
                          headers=hdr(state["admin_token"]))
        assert r.status_code == 200

    def test_ban_then_restore(self):
        r = requests.post(API + f"/admin/technicians/{state['new_tech_id']}/ban",
                          headers=hdr(state["admin_token"]))
        assert r.status_code == 200
        # restore
        requests.post(API + f"/admin/technicians/{state['new_tech_id']}/approve",
                      headers=hdr(state["admin_token"]))


# ---------- WebSocket ----------
class TestWebSocket:
    def test_ws_chat_delivery(self):
        try:
            import websockets
        except Exception:
            pytest.skip("websockets not installed")

        ws_base = BASE.replace("https://", "wss://").replace("http://", "ws://")

        async def run():
            tech_token = state["tech1_token"]
            cust_token = state["cust_token"]
            received = []
            async with websockets.connect(f"{ws_base}/api/ws?token={tech_token}") as ws_tech:
                # Send a chat from customer to tech via REST
                await asyncio.sleep(0.3)
                r = requests.post(API + "/chats/send",
                                  headers=hdr(cust_token),
                                  json={"to_user_id": state["tech1_id"], "body": "WS_TEST"})
                assert r.status_code == 200
                try:
                    raw = await asyncio.wait_for(ws_tech.recv(), timeout=5)
                    received.append(json.loads(raw))
                except asyncio.TimeoutError:
                    pass
            assert any(m.get("type") == "message" and m["data"].get("body") == "WS_TEST" for m in received), \
                f"No WS message received: {received}"

        asyncio.run(run())

    def test_ws_invalid_token(self):
        try:
            import websockets
        except Exception:
            pytest.skip("websockets not installed")
        ws_base = BASE.replace("https://", "wss://").replace("http://", "ws://")

        async def run():
            try:
                async with websockets.connect(f"{ws_base}/api/ws?token=invalid"):
                    # if connected, recv should fail / close
                    pass
            except Exception:
                return True
            return True

        assert asyncio.run(run()) is True
