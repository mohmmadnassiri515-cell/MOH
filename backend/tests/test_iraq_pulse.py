"""Iraq Pulse backend API tests"""
import os
import pytest
import requests

BASE_URL = os.environ.get('EXPO_PUBLIC_BACKEND_URL', 'https://social-pulse-iraq.preview.emergentagent.com').rstrip('/')
API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def s():
    sess = requests.Session()
    sess.headers.update({"Content-Type": "application/json"})
    return sess


# ===== Posts =====
class TestPosts:
    def test_root(self, s):
        r = s.get(f"{API}/")
        assert r.status_code == 200
        assert "Iraq Pulse" in r.json().get("message", "")

    def test_get_all_posts(self, s):
        r = s.get(f"{API}/posts", timeout=30)
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list) and len(data) >= 10
        p = data[0]
        # bilingual + structure
        for k in ("id", "author", "content_ar", "content_en", "category", "sentiment", "platform", "engagement"):
            assert k in p
        assert p["content_ar"] and p["content_en"]
        assert p["category"] in ("politics", "economy", "society")
        assert p["sentiment"] in ("positive", "negative", "neutral")

    @pytest.mark.parametrize("cat", ["politics", "economy", "society"])
    def test_filter_category(self, s, cat):
        r = s.get(f"{API}/posts", params={"category": cat}, timeout=20)
        assert r.status_code == 200
        data = r.json()
        assert all(p["category"] == cat for p in data)

    def test_get_single_post(self, s):
        all_r = s.get(f"{API}/posts", timeout=20).json()
        pid = all_r[0]["id"]
        r = s.get(f"{API}/posts/{pid}", timeout=20)
        assert r.status_code == 200
        assert r.json()["id"] == pid

    def test_get_post_404(self, s):
        r = s.get(f"{API}/posts/nonexistent-id-xyz", timeout=20)
        assert r.status_code == 404


# ===== Trending =====
class TestTrending:
    def test_get_trending(self, s):
        r = s.get(f"{API}/trending", timeout=20)
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list) and len(data) >= 8
        t = data[0]
        for k in ("tag_ar", "tag_en", "posts_count", "change_pct", "sentiment"):
            assert k in t
        # sorted desc by posts_count
        counts = [t["posts_count"] for t in data]
        assert counts == sorted(counts, reverse=True)


# ===== Sentiment =====
class TestSentiment:
    def test_sentiment_breakdown(self, s):
        r = s.get(f"{API}/sentiment", timeout=20)
        assert r.status_code == 200
        d = r.json()
        for k in ("positive", "negative", "neutral", "total", "by_category"):
            assert k in d
        assert d["total"] == d["positive"] + d["negative"] + d["neutral"]
        assert isinstance(d["by_category"], dict) and len(d["by_category"]) >= 1
        for cat, breakdown in d["by_category"].items():
            assert {"positive", "negative", "neutral"}.issubset(breakdown.keys())


# ===== Predictions =====
class TestPredictions:
    def test_get_predictions(self, s):
        r = s.get(f"{API}/predictions", timeout=90)
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list) and len(data) >= 3
        p = data[0]
        for k in ("id", "category", "title_en", "title_ar", "summary_en", "summary_ar", "confidence", "horizon"):
            assert k in p
        assert 0 <= p["confidence"] <= 1
        assert p["horizon"] in ("short", "mid", "long")
        assert p["category"] in ("politics", "economy", "society")

    def test_predictions_regenerate(self, s):
        r = s.get(f"{API}/predictions", params={"regenerate": "true"}, timeout=120)
        assert r.status_code == 200
        assert isinstance(r.json(), list) and len(r.json()) >= 3


# ===== Analyze =====
class TestAnalyze:
    def test_analyze_english(self, s):
        r = s.post(f"{API}/analyze", json={
            "text": "Iraq's economy is showing promising growth in tech sector.",
            "language": "en"
        }, timeout=60)
        assert r.status_code == 200
        d = r.json()
        for k in ("sentiment", "score", "summary_en", "summary_ar", "key_points"):
            assert k in d
        assert d["sentiment"] in ("positive", "negative", "neutral")
        assert -1 <= d["score"] <= 1
        assert isinstance(d["key_points"], list) and len(d["key_points"]) >= 1

    def test_analyze_arabic(self, s):
        r = s.post(f"{API}/analyze", json={
            "text": "أزمة الكهرباء في الجنوب تتفاقم مع ارتفاع درجات الحرارة.",
            "language": "ar"
        }, timeout=60)
        assert r.status_code == 200
        d = r.json()
        assert d["sentiment"] in ("positive", "negative", "neutral")
