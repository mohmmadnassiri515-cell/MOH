from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import random
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict
import uuid
from datetime import datetime, timezone, timedelta

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

app = FastAPI()
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


# ============ MODELS ============
class Post(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    author: str
    handle: str
    platform: str  # twitter, facebook, youtube, telegram
    content_ar: str
    content_en: str
    category: str  # politics, economy, society
    sentiment: str  # positive, negative, neutral
    engagement: int
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    hashtags: List[str] = []


class TrendingTopic(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    tag_ar: str
    tag_en: str
    posts_count: int
    change_pct: float
    sentiment: str


class SentimentBreakdown(BaseModel):
    positive: int
    negative: int
    neutral: int
    total: int
    by_category: Dict[str, Dict[str, int]]


class Prediction(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    category: str  # politics, economy, society
    title_ar: str
    title_en: str
    summary_ar: str
    summary_en: str
    confidence: float
    horizon: str  # short, mid, long
    generated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class AnalysisRequest(BaseModel):
    text: str
    language: str = "en"


class AnalysisResponse(BaseModel):
    sentiment: str
    score: float
    summary_ar: str
    summary_en: str
    key_points: List[str]


# ============ SEED DATA ============
SEED_POSTS = [
    {
        "author": "Ahmed Al-Baghdadi", "handle": "@AhmedBGH", "platform": "twitter",
        "content_ar": "الاستثمار في البنية التحتية في بغداد يتسارع، مشاريع الطرق الجديدة ستغير وجه العاصمة خلال السنتين القادمتين.",
        "content_en": "Infrastructure investment in Baghdad is accelerating; new road projects will transform the capital in the next two years.",
        "category": "economy", "sentiment": "positive", "engagement": 4820,
        "hashtags": ["#بغداد", "#العراق", "#Baghdad", "#Iraq"]
    },
    {
        "author": "Sara Mohammed", "handle": "@SaraM_IQ", "platform": "facebook",
        "content_ar": "أزمة الكهرباء في الجنوب تتفاقم مع ارتفاع درجات الحرارة، نحتاج حلولاً جذرية لا وعوداً.",
        "content_en": "Electricity crisis in the south worsens with rising temperatures. We need radical solutions, not promises.",
        "category": "society", "sentiment": "negative", "engagement": 9210,
        "hashtags": ["#كهرباء", "#البصرة", "#Electricity"]
    },
    {
        "author": "Iraq Economic Watch", "handle": "@IQEconomy", "platform": "twitter",
        "content_ar": "الدينار العراقي يسجل استقراراً نسبياً أمام الدولار هذا الأسبوع، مع توقعات بتحسن أسعار النفط.",
        "content_en": "Iraqi dinar shows relative stability against the dollar this week with expected oil price improvements.",
        "category": "economy", "sentiment": "neutral", "engagement": 2140,
        "hashtags": ["#الدينار", "#النفط", "#Dinar", "#Oil"]
    },
    {
        "author": "Mustafa Karim", "handle": "@MustafaK", "platform": "youtube",
        "content_ar": "جيل الشباب في العراق يتجه نحو ريادة الأعمال والتكنولوجيا، مستقبل واعد للاقتصاد الرقمي.",
        "content_en": "Iraqi youth are moving toward entrepreneurship and tech. A promising future for the digital economy.",
        "category": "society", "sentiment": "positive", "engagement": 6730,
        "hashtags": ["#شباب_العراق", "#تكنولوجيا", "#IraqiYouth"]
    },
    {
        "author": "Political Analyst IQ", "handle": "@PolIQ", "platform": "twitter",
        "content_ar": "الحوار السياسي بين الكتل يواجه تحديات جديدة، لكن توافق الإطار التنسيقي قد يفتح أفقاً جديداً.",
        "content_en": "Political dialogue between blocs faces new challenges, but Coordination Framework consensus may open new horizons.",
        "category": "politics", "sentiment": "neutral", "engagement": 3480,
        "hashtags": ["#السياسة", "#العراق", "#IraqPolitics"]
    },
    {
        "author": "Nour Al-Najafi", "handle": "@NourNajaf", "platform": "telegram",
        "content_ar": "مهرجان بابل الدولي يعود هذا العام بمشاركة دول عربية، الثقافة العراقية تنهض من جديد.",
        "content_en": "Babylon International Festival returns this year with Arab nations participating. Iraqi culture is rising again.",
        "category": "society", "sentiment": "positive", "engagement": 5120,
        "hashtags": ["#بابل", "#ثقافة", "#Babylon"]
    },
    {
        "author": "Baghdad Traffic", "handle": "@BGHTraffic", "platform": "twitter",
        "content_ar": "ازدحام مروري شديد في ساحة التحرير بسبب أعمال الصيانة، ينصح بالطرق البديلة.",
        "content_en": "Heavy traffic in Tahrir Square due to maintenance work. Alternative routes recommended.",
        "category": "society", "sentiment": "negative", "engagement": 1230,
        "hashtags": ["#بغداد", "#المرور"]
    },
    {
        "author": "Kurdistan Business", "handle": "@KRGBiz", "platform": "facebook",
        "content_ar": "أربيل تشهد افتتاح أكبر مركز تكنولوجي في الشرق الأوسط، استثمارات بمليارات الدولارات.",
        "content_en": "Erbil opens the largest tech hub in the Middle East with billions in investment.",
        "category": "economy", "sentiment": "positive", "engagement": 8450,
        "hashtags": ["#أربيل", "#تكنولوجيا", "#Erbil", "#Tech"]
    },
    {
        "author": "Iraqi Voices", "handle": "@IQVoices", "platform": "twitter",
        "content_ar": "ارتفاع أسعار المواد الغذائية يثقل كاهل العائلات، الحكومة مطالبة بتدخل عاجل.",
        "content_en": "Rising food prices burden families. Government urged to intervene urgently.",
        "category": "economy", "sentiment": "negative", "engagement": 7890,
        "hashtags": ["#الأسعار", "#العراق"]
    },
    {
        "author": "Dr. Layla Hassan", "handle": "@DrLaylaH", "platform": "twitter",
        "content_ar": "نسبة التعليم ترتفع في العراق بمعدل 12% خلال السنوات الثلاث الماضية، مؤشرات مشجعة.",
        "content_en": "Education rates in Iraq rose by 12% over the past three years. Encouraging indicators.",
        "category": "society", "sentiment": "positive", "engagement": 3920,
        "hashtags": ["#التعليم", "#العراق", "#Education"]
    },
]

SEED_TRENDS = [
    {"tag_ar": "#العراق", "tag_en": "#Iraq", "posts_count": 124800, "change_pct": 12.4, "sentiment": "neutral"},
    {"tag_ar": "#بغداد", "tag_en": "#Baghdad", "posts_count": 54300, "change_pct": 8.7, "sentiment": "positive"},
    {"tag_ar": "#الكهرباء", "tag_en": "#Electricity", "posts_count": 28900, "change_pct": 34.2, "sentiment": "negative"},
    {"tag_ar": "#الدينار", "tag_en": "#Dinar", "posts_count": 19200, "change_pct": -3.1, "sentiment": "neutral"},
    {"tag_ar": "#أربيل", "tag_en": "#Erbil", "posts_count": 15400, "change_pct": 22.8, "sentiment": "positive"},
    {"tag_ar": "#البصرة", "tag_en": "#Basra", "posts_count": 13700, "change_pct": 5.3, "sentiment": "neutral"},
    {"tag_ar": "#شباب_العراق", "tag_en": "#IraqiYouth", "posts_count": 11200, "change_pct": 18.9, "sentiment": "positive"},
    {"tag_ar": "#الأسعار", "tag_en": "#Prices", "posts_count": 9800, "change_pct": 27.5, "sentiment": "negative"},
]


async def seed_if_empty():
    count = await db.posts.count_documents({})
    if count == 0:
        docs = []
        now = datetime.now(timezone.utc)
        for i, p in enumerate(SEED_POSTS):
            obj = Post(**p, timestamp=now - timedelta(hours=i * 2 + random.randint(0, 5)))
            docs.append(obj.model_dump())
        await db.posts.insert_many(docs)
        logger.info(f"Seeded {len(docs)} posts")

    tcount = await db.trending.count_documents({})
    if tcount == 0:
        tdocs = [TrendingTopic(**t).model_dump() for t in SEED_TRENDS]
        await db.trending.insert_many(tdocs)
        logger.info(f"Seeded {len(tdocs)} trending topics")


# ============ LLM HELPER ============
async def generate_predictions_via_llm() -> List[Prediction]:
    """Generate future predictions about Iraq using Gemini via emergentintegrations."""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        import json as _json

        prompt = (
            "You are a geopolitical and socio-economic analyst specializing in Iraq. "
            "Generate 6 concise forward-looking predictions about Iraq covering politics, economy, and society. "
            "Return ONLY valid JSON array, no prose, no markdown fences. "
            "Each object must have keys: category (politics|economy|society), title_en, title_ar, "
            "summary_en (2 sentences), summary_ar (2 sentences in Arabic), "
            "confidence (float 0..1), horizon (short|mid|long). "
            "Focus on realistic data-driven outlooks on reform, oil markets, youth, infrastructure, regional relations."
        )

        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"predictions-{uuid.uuid4()}",
            system_message="You output only clean JSON arrays."
        ).with_model("gemini", "gemini-2.5-flash")

        resp = await chat.send_message(UserMessage(text=prompt))
        text = resp.strip()
        # Strip code fences if present
        if text.startswith("```"):
            text = text.split("```", 2)[1]
            if text.startswith("json"):
                text = text[4:]
            text = text.strip("` \n")
        data = _json.loads(text)
        preds = [Prediction(**item) for item in data]
        return preds
    except Exception as e:
        logger.error(f"LLM prediction failed: {e}; using fallback")
        return _fallback_predictions()


def _fallback_predictions() -> List[Prediction]:
    fallback = [
        {
            "category": "politics",
            "title_en": "Coalition Realignment Expected",
            "title_ar": "إعادة تموضع متوقعة للتحالفات",
            "summary_en": "Political blocs are likely to renegotiate coalitions ahead of the next electoral cycle. Expect incremental reform with cautious reshuffling.",
            "summary_ar": "من المرجح أن تعيد الكتل السياسية التفاوض على تحالفاتها قبل الدورة الانتخابية المقبلة. يُتوقع إصلاح تدريجي مع تعديلات حذرة.",
            "confidence": 0.72, "horizon": "mid"
        },
        {
            "category": "economy",
            "title_en": "Non-Oil Sector Growth",
            "title_ar": "نمو القطاعات غير النفطية",
            "summary_en": "Tech and agriculture are poised to grow 8-12% driven by youth entrepreneurship and regional trade. Oil revenues will remain dominant but diversification efforts will gain traction.",
            "summary_ar": "من المتوقع أن تنمو قطاعات التكنولوجيا والزراعة بنسبة 8-12٪ مدفوعة بريادة الأعمال الشبابية والتجارة الإقليمية. ستبقى عائدات النفط مهيمنة لكن جهود التنويع ستكتسب زخماً.",
            "confidence": 0.68, "horizon": "mid"
        },
        {
            "category": "society",
            "title_en": "Digital Youth Movement",
            "title_ar": "حركة الشباب الرقمية",
            "summary_en": "Over 60% of Iraqis under 25 are active on social platforms, shaping public discourse. Expect civic tech and digital activism to influence policy.",
            "summary_ar": "أكثر من 60٪ من العراقيين دون سن 25 ناشطون على المنصات الاجتماعية ويشكّلون الخطاب العام. يُتوقع أن تؤثر التكنولوجيا المدنية والنشاط الرقمي على السياسات.",
            "confidence": 0.81, "horizon": "short"
        },
        {
            "category": "economy",
            "title_en": "Infrastructure Mega Projects",
            "title_ar": "مشاريع البنية التحتية الكبرى",
            "summary_en": "Highway, rail and port expansions will attract 15B+ USD foreign investment over 3 years. Baghdad metro feasibility studies advance.",
            "summary_ar": "ستجذب توسعات الطرق والسكك والموانئ استثمارات أجنبية تزيد عن 15 مليار دولار خلال 3 سنوات. تتقدم دراسات جدوى مترو بغداد.",
            "confidence": 0.65, "horizon": "long"
        },
        {
            "category": "politics",
            "title_en": "Regional Diplomacy Reset",
            "title_ar": "إعادة ضبط للدبلوماسية الإقليمية",
            "summary_en": "Iraq is expected to deepen ties with Gulf states while balancing relations with Iran and Turkey. Trade corridors will be a key diplomatic lever.",
            "summary_ar": "يُتوقع أن يعمّق العراق علاقاته مع دول الخليج مع موازنة علاقاته مع إيران وتركيا. ستكون الممرات التجارية رافعة دبلوماسية رئيسية.",
            "confidence": 0.70, "horizon": "mid"
        },
        {
            "category": "society",
            "title_en": "Climate Adaptation Urgency",
            "title_ar": "إلحاحية التكيف المناخي",
            "summary_en": "Water scarcity and heatwaves will drive urgent adaptation programs in agriculture and urban planning. Southern provinces face the highest risk.",
            "summary_ar": "ستدفع ندرة المياه وموجات الحر إلى برامج تكيف عاجلة في الزراعة والتخطيط العمراني. تواجه المحافظات الجنوبية المخاطر الأعلى.",
            "confidence": 0.85, "horizon": "short"
        },
    ]
    return [Prediction(**f) for f in fallback]


# ============ ROUTES ============
@api_router.get("/")
async def root():
    return {"message": "Iraq Pulse API", "version": "1.0"}


@api_router.get("/posts", response_model=List[Post])
async def get_posts(category: Optional[str] = None, sentiment: Optional[str] = None, limit: int = 50):
    await seed_if_empty()
    query = {}
    if category and category != "all":
        query["category"] = category
    if sentiment and sentiment != "all":
        query["sentiment"] = sentiment
    docs = await db.posts.find(query, {"_id": 0}).sort("timestamp", -1).to_list(limit)
    return [Post(**d) for d in docs]


@api_router.get("/posts/{post_id}", response_model=Post)
async def get_post(post_id: str):
    doc = await db.posts.find_one({"id": post_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Post not found")
    return Post(**doc)


@api_router.get("/trending", response_model=List[TrendingTopic])
async def get_trending():
    await seed_if_empty()
    docs = await db.trending.find({}, {"_id": 0}).sort("posts_count", -1).to_list(50)
    return [TrendingTopic(**d) for d in docs]


@api_router.get("/sentiment", response_model=SentimentBreakdown)
async def get_sentiment():
    await seed_if_empty()
    pipeline = [
        {"$group": {
            "_id": {"category": "$category", "sentiment": "$sentiment"},
            "count": {"$sum": 1},
        }}
    ]
    positive = negative = neutral = 0
    by_cat: Dict[str, Dict[str, int]] = {}
    async for row in db.posts.aggregate(pipeline):
        c = row["_id"].get("category", "society")
        s = row["_id"].get("sentiment", "neutral")
        n = row["count"]
        by_cat.setdefault(c, {"positive": 0, "negative": 0, "neutral": 0})
        by_cat[c][s] = by_cat[c].get(s, 0) + n
        if s == "positive": positive += n
        elif s == "negative": negative += n
        else: neutral += n
    return SentimentBreakdown(
        positive=positive, negative=negative, neutral=neutral,
        total=positive + negative + neutral, by_category=by_cat
    )


@api_router.get("/predictions", response_model=List[Prediction])
async def get_predictions(regenerate: bool = False):
    """Return cached predictions; regenerate with LLM if requested or cache empty/stale."""
    if not regenerate:
        docs = await db.predictions.find({}, {"_id": 0}).sort("generated_at", -1).to_list(20)
        if docs:
            # Check staleness (24h)
            latest = docs[0].get("generated_at")
            if isinstance(latest, datetime):
                age = datetime.now(timezone.utc) - latest.replace(tzinfo=timezone.utc) if latest.tzinfo is None else datetime.now(timezone.utc) - latest
                if age < timedelta(hours=24):
                    return [Prediction(**d) for d in docs]

    preds = await generate_predictions_via_llm()
    # Replace cache
    await db.predictions.delete_many({})
    await db.predictions.insert_many([p.model_dump() for p in preds])
    # Return without _id
    return preds


@api_router.post("/analyze", response_model=AnalysisResponse)
async def analyze_text(req: AnalysisRequest):
    """AI-powered text analysis producing bilingual summary + sentiment."""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        import json as _json

        prompt = (
            "Analyze the following social media text about Iraq. "
            "Return ONLY JSON with keys: sentiment (positive|negative|neutral), "
            "score (float -1..1), summary_en (1 sentence), summary_ar (1 sentence Arabic), "
            "key_points (array of 3 short bullet strings in English). "
            f"TEXT: ```{req.text}```"
        )
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"analyze-{uuid.uuid4()}",
            system_message="You output only clean JSON."
        ).with_model("gemini", "gemini-2.5-flash")
        resp = await chat.send_message(UserMessage(text=prompt))
        text = resp.strip()
        if text.startswith("```"):
            text = text.split("```", 2)[1]
            if text.startswith("json"):
                text = text[4:]
            text = text.strip("` \n")
        data = _json.loads(text)
        return AnalysisResponse(**data)
    except Exception as e:
        logger.error(f"analyze failed: {e}")
        # Fallback heuristic
        txt = req.text.lower()
        neg_words = ["crisis", "bad", "worse", "fail", "أزمة", "سيء", "فشل"]
        pos_words = ["good", "great", "growth", "promising", "جيد", "نمو", "واعد"]
        sentiment = "neutral"; score = 0.0
        if any(w in txt for w in neg_words):
            sentiment, score = "negative", -0.6
        elif any(w in txt for w in pos_words):
            sentiment, score = "positive", 0.6
        return AnalysisResponse(
            sentiment=sentiment, score=score,
            summary_en="Automated fallback summary — upstream AI unavailable.",
            summary_ar="ملخص تلقائي احتياطي — الذكاء الاصطناعي غير متاح.",
            key_points=["Automatic analysis", "Limited context", "Retry later"]
        )


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def on_startup():
    await seed_if_empty()
    logger.info("Iraq Pulse API started")


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
