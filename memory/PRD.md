# Iraq Pulse - Product Requirements

## Overview
Bilingual (Arabic RTL / English LTR) mobile app that aggregates social media discussions about Iraq, analyzes sentiment, tracks trends, and generates AI-powered future predictions.

## Tech Stack
- Frontend: React Native Expo SDK 54 with expo-router (tab navigation)
- Backend: FastAPI + MongoDB (motor async)
- AI: Emergent Universal LLM key → Gemini 2.5 Flash via emergentintegrations

## Key Features (Implemented)
1. **Landing screen** with Iraqi flag accent + CTA
2. **Feed tab** — social posts across Twitter/Facebook/YouTube/Telegram, filter by category (all/politics/economy/society), sentiment badges, pull-to-refresh
3. **Trends tab** — ranked trending hashtags with % change, platform count, sentiment color
4. **Sentiment tab** — aggregate positive/negative/neutral bars + stacked-bar breakdown per category
5. **Predictions tab** — AI-generated forward outlooks (politics/economy/society) with confidence + horizon; Regenerate with AI button
6. **Post detail screen** — full post + AI Analyze button (sentiment, bilingual summary, key points)
7. **Language toggle** (EN / عربي) persisted in context, RTL-aware layouts
8. **Design** — dark obsidian theme, Iraqi red/white/green accents, card-based UI

## Endpoints (all prefixed /api)
- GET /posts?category=&sentiment=
- GET /posts/{id}
- GET /trending
- GET /sentiment
- GET /predictions?regenerate=
- POST /analyze  {text, language}

## Integrations
- Emergent LLM Key (Gemini 2.5 Flash) for predictions and on-demand post analysis with heuristic fallback.

## Mock Data
Social posts currently seeded as curated demo content (10 posts, 8 trending topics). Real platform APIs can be wired later.
