"""Backend API tests for Pulse of Life (نبض الحياة)."""
import os
import time
import uuid
import pytest
import requests
from pymongo import MongoClient

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://pulse-emergency.preview.emergentagent.com").rstrip("/")
MONGO_URL = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
DB_NAME = os.environ.get("DB_NAME", "pulse_life")


@pytest.fixture(scope="module")
def api():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="module")
def seeded_token(api):
    r = api.post(f"{BASE_URL}/api/auth/login", json={"email": "ahmed@test.com", "password": "test1234"})
    assert r.status_code == 200, f"login failed {r.status_code} {r.text}"
    return r.json()["token"]


@pytest.fixture(scope="module")
def new_user(api):
    email = f"TEST_{uuid.uuid4().hex[:8]}@test.com"
    r = api.post(f"{BASE_URL}/api/auth/register", json={
        "name": "TEST User",
        "email": email,
        "phone": "+966500000099",
        "password": "test1234",
    })
    assert r.status_code == 200, r.text
    data = r.json()
    return {"token": data["token"], "user": data["user"], "email": email}


# ====== Auth tests ======
class TestAuth:
    def test_login_returns_token_and_user(self, api):
        r = api.post(f"{BASE_URL}/api/auth/login", json={"email": "ahmed@test.com", "password": "test1234"})
        assert r.status_code == 200
        body = r.json()
        assert "token" in body and isinstance(body["token"], str)
        assert "user" in body
        u = body["user"]
        assert "password_hash" not in u
        assert "_id" not in u
        assert u["email"] == "ahmed@test.com"

    def test_login_wrong_password(self, api):
        r = api.post(f"{BASE_URL}/api/auth/login", json={"email": "ahmed@test.com", "password": "wrong"})
        assert r.status_code == 401

    def test_register_flow(self, new_user):
        assert new_user["token"]
        assert new_user["user"]["medical_profile_completed"] is False
        assert "password_hash" not in new_user["user"]

    def test_register_duplicate(self, api, new_user):
        r = api.post(f"{BASE_URL}/api/auth/register", json={
            "name": "Dup", "email": new_user["email"], "phone": "+1", "password": "test1234"
        })
        assert r.status_code == 400

    def test_me_requires_auth(self, api):
        r = api.get(f"{BASE_URL}/api/auth/me")
        assert r.status_code == 401

    def test_me_with_bearer(self, api, seeded_token):
        r = api.get(f"{BASE_URL}/api/auth/me", headers={"Authorization": f"Bearer {seeded_token}"})
        assert r.status_code == 200
        body = r.json()
        assert "password_hash" not in body
        assert "_id" not in body
        assert body["email"] == "ahmed@test.com"


# ====== Medical profile / encryption ======
class TestMedicalProfile:
    def test_save_and_get_profile_decrypted(self, api, new_user):
        headers = {"Authorization": f"Bearer {new_user['token']}"}
        payload = {
            "blood_type": "O+",
            "allergies": ["Penicillin", "Peanuts"],
            "medications": ["Aspirin"],
            "chronic_conditions": ["Diabetes"],
            "emergency_contact_name": "Sister Layla",
            "emergency_contact_phone": "+966500000002",
            "home_address": "Riyadh, KSA",
            "bpm_min": 50, "bpm_max": 130, "spo2_min": 92, "temp_max": 38.5,
        }
        r = api.post(f"{BASE_URL}/api/medical-profile", json=payload, headers=headers)
        assert r.status_code == 200, r.text

        r2 = api.get(f"{BASE_URL}/api/medical-profile", headers=headers)
        assert r2.status_code == 200
        body = r2.json()
        # decrypted values
        assert body["emergency_contact_name"] == "Sister Layla"
        assert body["emergency_contact_phone"] == "+966500000002"
        assert body["blood_type"] == "O+"
        assert "Penicillin" in body["allergies"]
        assert "Aspirin" in body["medications"]
        assert "_id" not in body

    def test_raw_mongo_stores_encrypted(self, new_user):
        mc = MongoClient(MONGO_URL)
        doc = mc[DB_NAME]["medical_profiles"].find_one({"user_id": new_user["user"]["id"]})
        assert doc is not None
        # sensitive str fields prefix
        assert doc["emergency_contact_phone"].startswith("enc::"), doc["emergency_contact_phone"]
        assert doc["blood_type"].startswith("enc::")
        assert doc["emergency_contact_name"].startswith("enc::")
        # list fields each item encrypted
        assert all(x.startswith("enc::") for x in doc["allergies"])
        assert all(x.startswith("enc::") for x in doc["medications"])
        mc.close()


# ====== Vitals ======
class TestVitals:
    def test_normal_vitals_no_alert(self, api, new_user):
        headers = {"Authorization": f"Bearer {new_user['token']}"}
        r = api.post(f"{BASE_URL}/api/vitals", json={"bpm": 75, "spo2": 98, "temperature": 36.8}, headers=headers)
        assert r.status_code == 200
        body = r.json()
        assert body["saved"] is True
        assert body["alert"] is None

    def test_critical_bpm_triggers_alert(self, api, new_user):
        headers = {"Authorization": f"Bearer {new_user['token']}"}
        # Need a fresh user so no recent alert exists (cooldown)
        email = f"TEST_crit_{uuid.uuid4().hex[:6]}@test.com"
        reg = api.post(f"{BASE_URL}/api/auth/register", json={
            "name": "TEST Crit", "email": email, "phone": "+9", "password": "test1234",
        }).json()
        h2 = {"Authorization": f"Bearer {reg['token']}"}
        # Save profile (with emergency contact so notified=True)
        api.post(f"{BASE_URL}/api/medical-profile", json={
            "emergency_contact_name": "EC", "emergency_contact_phone": "+111",
            "bpm_min": 50, "bpm_max": 130, "spo2_min": 92, "temp_max": 38.5,
        }, headers=h2)
        r = api.post(f"{BASE_URL}/api/vitals", json={"bpm": 150, "spo2": 98, "temperature": 36.8}, headers=h2)
        assert r.status_code == 200
        body = r.json()
        assert body["alert"] is not None
        assert body["alert"]["alert_type"] == "auto_vital_critical"
        assert body["alert"]["emergency_contact_notified"] is True
        assert "user_id" not in body["alert"]

        # rapid duplicate should NOT spam
        r2 = api.post(f"{BASE_URL}/api/vitals", json={"bpm": 160, "spo2": 98, "temperature": 36.8}, headers=h2)
        assert r2.json()["alert"] is None, "Should not create duplicate alert within 2min"

    def test_low_spo2_triggers_alert(self, api):
        email = f"TEST_spo2_{uuid.uuid4().hex[:6]}@test.com"
        reg = api.post(f"{BASE_URL}/api/auth/register", json={
            "name": "T", "email": email, "phone": "+9", "password": "test1234",
        }).json()
        h = {"Authorization": f"Bearer {reg['token']}"}
        api.post(f"{BASE_URL}/api/medical-profile", json={
            "emergency_contact_name": "EC", "emergency_contact_phone": "+111",
        }, headers=h)
        r = api.post(f"{BASE_URL}/api/vitals", json={"bpm": 80, "spo2": 85, "temperature": 36.8}, headers=h)
        assert r.json()["alert"] is not None

    def test_high_temp_triggers_alert(self, api):
        email = f"TEST_tmp_{uuid.uuid4().hex[:6]}@test.com"
        reg = api.post(f"{BASE_URL}/api/auth/register", json={
            "name": "T", "email": email, "phone": "+9", "password": "test1234",
        }).json()
        h = {"Authorization": f"Bearer {reg['token']}"}
        api.post(f"{BASE_URL}/api/medical-profile", json={
            "emergency_contact_name": "EC", "emergency_contact_phone": "+111",
        }, headers=h)
        r = api.post(f"{BASE_URL}/api/vitals", json={"bpm": 80, "spo2": 98, "temperature": 39.5}, headers=h)
        assert r.json()["alert"] is not None

    def test_latest_and_history(self, api, new_user):
        headers = {"Authorization": f"Bearer {new_user['token']}"}
        r = api.get(f"{BASE_URL}/api/vitals/latest", headers=headers)
        assert r.status_code == 200
        latest = r.json()
        assert "_id" not in latest and "user_id" not in latest
        r2 = api.get(f"{BASE_URL}/api/vitals/history?limit=5", headers=headers)
        assert r2.status_code == 200
        assert isinstance(r2.json(), list)


# ====== Alerts ======
class TestAlerts:
    def test_sos_manual_alert(self, api, seeded_token):
        h = {"Authorization": f"Bearer {seeded_token}"}
        r = api.post(f"{BASE_URL}/api/alerts", json={
            "alert_type": "sos_manual",
            "message": "SOS test",
            "bpm": 88, "spo2": 97, "temperature": 36.8,
            "latitude": 24.7136, "longitude": 46.6753,
        }, headers=h)
        assert r.status_code == 200
        body = r.json()
        assert body["alert_type"] == "sos_manual"
        assert body["latitude"] == 24.7136
        assert body["emergency_contact_notified"] is True
        assert "user_id" not in body
        assert "_id" not in body

    def test_list_alerts_sorted(self, api, seeded_token):
        h = {"Authorization": f"Bearer {seeded_token}"}
        r = api.get(f"{BASE_URL}/api/alerts", headers=h)
        assert r.status_code == 200
        items = r.json()
        assert isinstance(items, list)
        assert len(items) > 0
        # sorted desc
        for i in range(len(items) - 1):
            assert items[i]["created_at"] >= items[i + 1]["created_at"]
        for it in items:
            assert "_id" not in it and "user_id" not in it


# ====== Device ======
class TestDevice:
    def test_status_and_toggle(self, api, seeded_token):
        h = {"Authorization": f"Bearer {seeded_token}"}
        r = api.get(f"{BASE_URL}/api/device/status", headers=h)
        assert r.status_code == 200
        s = r.json()
        assert "connected" in s
        assert "device_name" in s
        assert "user_id" not in s and "_id" not in s
        before = s["connected"]
        t = api.post(f"{BASE_URL}/api/device/toggle", headers=h)
        assert t.status_code == 200
        assert t.json()["connected"] != before
        # restore
        api.post(f"{BASE_URL}/api/device/toggle", headers=h)
