import React, { createContext, useContext, useState, useMemo, ReactNode } from "react";

export type Lang = "ar" | "en";

type Dict = Record<string, { ar: string; en: string }>;

const DICT: Dict = {
  app_name: { ar: "نبض العراق", en: "Iraq Pulse" },
  tagline: { ar: "تحليل ذكي لوسائل التواصل الاجتماعي", en: "Smart Social Intelligence" },
  tab_feed: { ar: "التغذية", en: "Feed" },
  tab_trends: { ar: "الرائج", en: "Trends" },
  tab_sentiment: { ar: "المشاعر", en: "Sentiment" },
  tab_predictions: { ar: "المستقبل", en: "Future" },
  all: { ar: "الكل", en: "All" },
  politics: { ar: "سياسة", en: "Politics" },
  economy: { ar: "اقتصاد", en: "Economy" },
  society: { ar: "مجتمع", en: "Society" },
  positive: { ar: "إيجابي", en: "Positive" },
  negative: { ar: "سلبي", en: "Negative" },
  neutral: { ar: "محايد", en: "Neutral" },
  engagement: { ar: "تفاعل", en: "Engagement" },
  posts: { ar: "منشور", en: "posts" },
  analyze: { ar: "تحليل بالذكاء الاصطناعي", en: "AI Analyze" },
  trending_now: { ar: "الأكثر تداولاً الآن", en: "Trending Now" },
  topics_tracked: { ar: "موضوع مُتتبّع", en: "topics tracked" },
  sentiment_overview: { ar: "نظرة عامة على المشاعر", en: "Sentiment Overview" },
  by_category: { ar: "حسب الفئة", en: "By Category" },
  future_title: { ar: "مستقبل العراق", en: "Future of Iraq" },
  future_sub: {
    ar: "توقعات ذكية مدعومة بالذكاء الاصطناعي",
    en: "AI-powered forward outlook",
  },
  regenerate: { ar: "تحديث بالذكاء الاصطناعي", en: "Regenerate with AI" },
  confidence: { ar: "الثقة", en: "Confidence" },
  horizon_short: { ar: "قصير المدى", en: "Short-term" },
  horizon_mid: { ar: "متوسط المدى", en: "Mid-term" },
  horizon_long: { ar: "طويل المدى", en: "Long-term" },
  key_points: { ar: "النقاط الرئيسية", en: "Key Points" },
  analyzing: { ar: "جاري التحليل...", en: "Analyzing..." },
  loading: { ar: "جاري التحميل...", en: "Loading..." },
  error_generic: { ar: "حدث خطأ", en: "Something went wrong" },
  retry: { ar: "إعادة المحاولة", en: "Retry" },
  summary: { ar: "الملخص", en: "Summary" },
  sources: { ar: "المصادر", en: "Sources" },
  total_posts: { ar: "إجمالي المنشورات", en: "Total Posts" },
  back: { ar: "رجوع", en: "Back" },
};

interface I18nCtx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: keyof typeof DICT) => string;
  isRTL: boolean;
}

const Ctx = createContext<I18nCtx | undefined>(undefined);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");
  const value = useMemo<I18nCtx>(
    () => ({
      lang,
      setLang,
      t: (key) => DICT[key]?.[lang] ?? String(key),
      isRTL: lang === "ar",
    }),
    [lang]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useI18n must be used inside I18nProvider");
  return v;
}
