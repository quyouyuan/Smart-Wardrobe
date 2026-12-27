# Smart Wardrobe

AI-powered intelligent wardrobe web application & native WeChat Mini Program.

- **Live Web App**: https://smartwardrobe-ai.cloud.run
- **Fallback URL**: https://smart-wardrobe-982624668657.asia-east1.run.app

## Features

1. **AI Clothing Recognition & Wardrobe Management** — Upload garment photos to extract dominant color, category, silhouette, and warmth attributes with searchable, filterable management.
2. **Weather & Preference Outfit Recommendations** — Combines live city weather (`/api/weather`), occasion, color harmony, and learned user style weights.
3. **AI Virtual Try-On Studio** — Layer outerwear, tops, bottoms, shoes, and accessories on a canvas or uploaded portrait photo with real-time harmony and warmth scoring.
4. **Outfit Planner & Daily OOTD Log** — 14-day calendar planner, mood & note logging, saved favorites, and automatic wear-count tracking.
5. **Preference Learning & Insights** — Dynamic style affinity weights from likes/skips, cost-per-wear analytics, top worn items, and wardrobe gap suggestions.

## Project Structure

- `src/` — React + Vite web application (Firebase Auth + Firestore Enterprise)
- `server.js` — Express server serving the built SPA and `/api/weather` proxy (Cloud Run)
- `firestore.rules` / `firebase-blueprint.json` — Owner-private Firestore security rules and schema blueprint
- `miniprogram/` — Native WeChat Mini Program (see [miniprogram/README.md](miniprogram/README.md))

## Local Development (Web)

```bash
bun install
bun run build
npm start
```

## WeChat Mini Program

Import `miniprogram/` into **WeChat DevTools**. For production release in Mainland China, configure your own ICP-licensed backend endpoint in `miniprogram/app.js` (`globalData.apiEndpoints`) and add it to the `request` legal domain allowlist in the WeChat MP console.