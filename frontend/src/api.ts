const BASE = process.env.EXPO_PUBLIC_BACKEND_URL || "";

export interface Post {
  id: string;
  author: string;
  handle: string;
  platform: string;
  content_ar: string;
  content_en: string;
  category: string;
  sentiment: string;
  engagement: number;
  timestamp: string;
  hashtags: string[];
}

export interface Trend {
  id: string;
  tag_ar: string;
  tag_en: string;
  posts_count: number;
  change_pct: number;
  sentiment: string;
}

export interface SentimentData {
  positive: number;
  negative: number;
  neutral: number;
  total: number;
  by_category: Record<string, { positive: number; negative: number; neutral: number }>;
}

export interface Prediction {
  id: string;
  category: string;
  title_ar: string;
  title_en: string;
  summary_ar: string;
  summary_en: string;
  confidence: number;
  horizon: string;
  generated_at: string;
}

export interface Analysis {
  sentiment: string;
  score: number;
  summary_ar: string;
  summary_en: string;
  key_points: string[];
}

async function j<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}/api${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
  });
  if (!res.ok) throw new Error(`${res.status}`);
  return res.json();
}

export const api = {
  getPosts: (category?: string, sentiment?: string) => {
    const q = new URLSearchParams();
    if (category && category !== "all") q.set("category", category);
    if (sentiment && sentiment !== "all") q.set("sentiment", sentiment);
    const s = q.toString();
    return j<Post[]>(`/posts${s ? `?${s}` : ""}`);
  },
  getPost: (id: string) => j<Post>(`/posts/${id}`),
  getTrending: () => j<Trend[]>(`/trending`),
  getSentiment: () => j<SentimentData>(`/sentiment`),
  getPredictions: (regenerate = false) =>
    j<Prediction[]>(`/predictions${regenerate ? "?regenerate=true" : ""}`),
  analyze: (text: string, language = "en") =>
    j<Analysis>(`/analyze`, { method: "POST", body: JSON.stringify({ text, language }) }),
};
