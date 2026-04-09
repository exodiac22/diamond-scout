# Diamond Scout

**MLB Front Office Job Intelligence Platform**

Automated monitoring of MLB team career pages for Director/VP-level baseball analytics and systems roles. Scrapes job boards on a 6-hour cron cycle, scores each posting against a candidate profile using AI, and delivers notifications via Telegram with a web dashboard for browsing and tracking.

---

## Architecture

```
┌──────────────────────────────────────────────────┐
│              Inngest Cron (every 6h)             │
│                                                  │
│  1. Scrape TeamWork Online (Axios + Cheerio)     │
│  2. Scrape Dayforce HCM (REST API)              │
│  3. Upsert + dedup to Supabase                  │
│  4. AI score new jobs (Claude Haiku)             │
│  5. Telegram notify for score >= 70              │
│  6. Mark stale postings inactive                 │
└──────────────┬───────────────────────────────────┘
               │
┌──────────────▼───────────────────────────────────┐
│           Next.js Dashboard (/jobs)              │
│                                                  │
│  • Sortable table with AI score badges           │
│  • Filter by source, score, status               │
│  • Detail view with full description             │
│  • Mark as applied / dismissed                   │
│  • Manual scan trigger                           │
└──────────────────────────────────────────────────┘
```

## Data Sources

| Platform | Method | Coverage |
|----------|--------|----------|
| **TeamWork Online** | HTML scraping (Axios + Cheerio) | All 30 MLB teams + MiLB affiliates |
| **Dayforce HCM** | REST API + CSRF handling | Arizona Diamondbacks (extensible) |
| MLB.com/careers | _Planned (v2)_ | MLB league-level roles |
| FanGraphs | _Planned (v2)_ | Analytics/R&D postings |

## AI Scoring

Each job posting is scored 0-100 by Claude Haiku against a configurable candidate profile:

- **Role seniority** (25%) — Director/VP/Manager = high
- **Baseball ops technology overlap** (30%) — Systems, analytics, R&D = high
- **CS/engineering relevance** (25%) — Full-stack, data, AI, cloud = high
- **Organization level** (10%) — MLB > Triple-A > Double-A
- **Bridge skill value** (10%) — Requires both tech AND baseball domain

Jobs scoring 70+ trigger instant Telegram notifications.

## Tech Stack

- **Framework:** Next.js 15 (App Router, TypeScript)
- **Database:** Supabase (PostgreSQL)
- **Scheduling:** Inngest (cron + step functions)
- **Scraping:** Axios + Cheerio (HTML), fetch (REST APIs)
- **AI Scoring:** Anthropic Claude Haiku 4.5
- **Notifications:** Telegram Bot API
- **Styling:** Tailwind CSS v4
- **Deployment:** Vercel

## Setup

### 1. Clone and install

```bash
git clone https://github.com/exodiac22/diamond-scout.git
cd diamond-scout
npm install
```

### 2. Environment variables

```bash
cp .env.example .env
```

Fill in your keys:
- `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` + `SUPABASE_SERVICE_ROLE_KEY`
- `ANTHROPIC_API_KEY`
- `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID`

### 3. Database

Run the migration in your Supabase SQL editor:

```bash
cat supabase/migrations/001_create_tables.sql
```

### 4. Run locally

```bash
npm run dev          # Next.js on :3000
npx inngest-cli dev  # Inngest dev server on :8288
```

### 5. Deploy to Vercel

```bash
vercel deploy
```

Add environment variables in Vercel dashboard. Inngest connects automatically.

## API Routes

| Route | Method | Description |
|-------|--------|-------------|
| `/api/jobs` | GET | List active jobs (supports `?source=`, `?minScore=`, `?status=` filters) |
| `/api/jobs` | PATCH | Update job status (`{ jobId, status }`) |
| `/api/jobs/trigger` | POST | Trigger manual scrape via Inngest |
| `/api/inngest` | GET/POST/PUT | Inngest webhook endpoint |

## Roadmap

- [ ] MLB.com/careers scraper (Playwright for React SPA)
- [ ] FanGraphs job board integration
- [ ] Auto-generated cover letter drafts for 90+ scored roles
- [ ] Historical analytics (posting frequency trends by team)
- [ ] Email digest for 50-69 scored jobs
- [ ] Discover additional Dayforce team namespaces

## License

MIT
