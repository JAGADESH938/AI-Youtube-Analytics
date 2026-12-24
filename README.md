# TubePulse — AI YouTube Analytics Tools

An AI-powered YouTube analytics and content optimization platform built with **Next.js 15 (App Router)**, **Clerk**, **Drizzle ORM + Neon PostgreSQL**, **Inngest**, **OpenRouter**, **Replicate**, **ImageKit**, and the **YouTube Data API v3**.

---

## Features & Modules

| Module | Route | Backend / Service | Description |
|---|---|---|---|
| Landing Page | `/` | Public | TubePulse overview & sign-in CTA |
| Auth (Sign In / Sign Up) | `/sign-in`, `/sign-up` | Clerk | User authentication & protected routes |
| Dashboard | `/dashboard` | Next.js | Central hub linking to all 8 AI tools |
| AI Thumbnail Generator | `/ai-thumbnail-generator` | `POST/GET /api/generate-thumbnail` + Inngest (`ai/generate-thumbnail`) | Generate 16:9 thumbnails via Replicate (`google/imagen-4-fast`) with optional reference image; gated by Clerk `premium` plan |
| Thumbnail Search | `/thumbnail-search` | `GET /api/thumbnail-search` | Search YouTube videos by keyword or visually similar thumbnail URL |
| AI Content Generator | `/ai-content-generator` | `POST /api/ai-content-generator` + Inngest (`ai/generateContent`) | Generates 3 SEO titles with scores, description, 10 tags, and a thumbnail |
| Trending Keywords | `/trending-keywords` | `GET /api/trending-keywords` + Inngest (`ai/trending-keywords`) | Extracts scored SEO keywords and related queries using OpenRouter + YouTube API |
| Outlier Detection | `/outlier` | `GET /api/outlier` | Finds standout videos using IQR outlier detection, views/day, engagement rate, and `smartScore` |
| Optimize Video | `/optimize-video` | `POST /api/optimize-video` | Compares YouTube video links (`youtube.com` & `youtu.be`) and surfaces the best metadata |
| Weekly Channel Report | `/report-generate` | `POST /api/report-generate` | Fetches channel stats from YouTube API and generates a coaching report via OpenRouter |
| AI Video Script Generator | `/video-script` | `POST /api/generate-script` | Generates an SEO-friendly video title and full script via OpenRouter |
| Billing | `/billing` | Clerk `<PricingTable />` | Subscription management |
| Profile | `/profile` | Clerk `<UserProfile />` | User account management |

---

## Tech Stack

- **Frontend:** Next.js `15.2.3` (App Router), React `18`, TypeScript `5.8`, Tailwind CSS `3.4`, shadcn/ui (Radix UI, `lucide-react`, `sonner`)
- **Backend:** Next.js Route Handlers, Inngest `3.52` (background workflows + server-side status proxy)
- **Database & ORM:** Neon PostgreSQL + Drizzle ORM (`drizzle-orm`, `drizzle-kit`)
  - Tables in `configs/schema.ts`: `users`, `thumbnails`, `AiContent`, `trendingKeywords`
- **AI & APIs:**
  - OpenRouter (`mistralai/mixtral-8x7b-instruct`, `google/gemini-2.0-flash-exp:free`)
  - Replicate (`google/imagen-4-fast`)
  - YouTube Data API v3
- **Auth & Billing:** Clerk (`@clerk/nextjs`)
- **Media Storage:** ImageKit (`imagekit`)

---

## Project Structure

```text
├── app/
│   ├── (auth)/
│   │   ├── sign-in/page.tsx
│   │   └── sign-up/page.tsx
│   ├── (routes)/
│   │   ├── ai-content-generator/
│   │   ├── ai-thumbnail-generator/
│   │   ├── billing/
│   │   ├── dashboard/
│   │   ├── optimize-video/
│   │   ├── outlier/
│   │   ├── profile/
│   │   ├── report-generate/
│   │   ├── thumbnail-search/
│   │   ├── trending-keywords/
│   │   ├── video-script/
│   │   ├── layout.tsx
│   │   └── provider.tsx
│   ├── _components/          # AppSidebar, AppHeader, VideoListSkeleton
│   ├── api/
│   │   ├── ai-content-generator/
│   │   ├── generate-script/
│   │   ├── generate-thumbnail/
│   │   ├── inngest/          # Inngest webhook + status proxy (/status)
│   │   ├── optimize-video/
│   │   ├── outlier/
│   │   ├── report-generate/
│   │   ├── thumbnail-search/
│   │   ├── trending-keywords/
│   │   └── user/
│   ├── layout.tsx
│   ├── page.tsx
│   └── provider.tsx
├── components/ui/            # shadcn/ui primitives
├── configs/                  # db.tsx, schema.ts
├── hooks/                    # use-mobile.tsx
├── inngest/                  # client.ts, functions.ts
├── lib/                      # utils.ts
├── public/                   # logo.svg, feature1–8.png
├── services/                 # GlobalApi.tsx (calls /api/inngest/status)
├── .env.example
├── .gitignore
├── drizzle.config.ts
├── middleware.tsx
├── next.config.ts
├── package.json
└── tailwind.config.ts
```

---

## Getting Started (Local Setup)

### Prerequisites
- Node.js 18+ and npm
- Accounts & API keys for Clerk, Neon PostgreSQL, OpenRouter, Replicate, YouTube Data API v3, and ImageKit

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env.local` and fill in your real keys:
```bash
cp .env.example .env.local
```
*(PowerShell: `Copy-Item .env.example .env.local`)*

Required variables:
```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up

DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require

OPENROUTER_API_KEY=sk-or-...
REPLICATE_API_KEY=r8_...
YOUTUBE_API_KEY=AIza...

IMAGEKIT_PUBLIC_KEY=public_...
IMAGEKIT_PRIVATE_KEY=private_...
IMAGEKIT_URLENDPOINT=https://ik.imagekit.io/...

INNGEST_SERVER_URL=http://127.0.0.1:8288/v1/events
INNGEST_SIGNING_KEY=
```
*(For backward compatibility, `DATABASE_URL` also falls back to `NEXT_PUBLIC_NEON_DB_CONNECTION_STRING`, and `IMAGEKIT_URLENDPOINT` also falls back to `IMAGEKIT_URL_ENDPOINT`.)*

### 3. Push the database schema
```bash
npx drizzle-kit push
```

### 4. Run the development servers (two terminals)
```bash
# Terminal 1 — Next.js app (http://localhost:3000)
npm run dev

# Terminal 2 — Inngest dev server (http://localhost:8288)
npx inngest-cli@latest dev -u http://localhost:3000/api/inngest
```

### 5. Type check & build
```bash
npx tsc --noEmit
npm run build
```

## License

For educational and project use.
