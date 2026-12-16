<div align="center">

# 🧠 MindPulse

**Transform long-form podcasts into actionable brain-training dashboards — executive hooks, mental models, active-recall quizzes, 3D flip flashcards, and 5-minute action challenges.**

[![Next.js 15](https://img.shields.io/badge/Next.js-15-black?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Gemini 3.5 Flash-Lite](https://img.shields.io/badge/Gemini-3.5_Flash--Lite-8E75B2?style=for-the-badge&logo=google&logoColor=white)](https://deepmind.google/technologies/gemini/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

</div>

---

## 🎯 Problem vs. Solution

| **The Problem** | **The MindPulse Solution** |
|----------------|---------------------------|
| 🎧 **Passive consumption** — Hours of podcasts watched, nothing retained | 🧠 **Active synthesis** — AI extracts mental models, not just summaries |
| 📝 **Forgetting curve** — 90% lost within a week | 🔄 **Spaced repetition** — 3D flip flashcards with SM-2 algorithm |
| ❓ **No verification** — "I think I understood it" | ✅ **Active recall** — Quiz questions with instant feedback |
| 📋 **No action** — Knowledge stays theoretical | ⚡ **5-min challenges** — Micro-experiments to apply learning immediately |
| 🗂️ **Scattered notes** — Highlights buried in apps | 📚 **Unified library** — Bento dashboard with progress tracking |

---

## ✨ Feature Matrix

| Feature | Icon | Description |
|---------|------|-------------|
| **Executive Hook** | 🎯 | 2–3 sentence high-signal summary for busy decision-makers |
| **Mental Models** | 🧩 | 6–8 named frameworks (First Principles, Inversion, Leverage, etc.) with confidence scores |
| **Active-Recall Quiz** | ❓ | 7–10 questions (MCQ, T/F, Short Answer) with explanations & difficulty ratings |
| **3D Flip Flashcards** | 🔄 | Interactive WebGL cards with spaced repetition (SM-2) scheduling |
| **5-Min Challenges** | ⚡ | Micro-experiments: Apply, Reflect, Experiment, Teach — one per mental model |
| **Bento Dashboard** | 📊 | CSS Grid layout: Hook · Models · Quiz · Flashcards · Challenges · Progress |
| **Local Library** | 📚 | IndexedDB persistence — offline access, tags, favorites, custom notes |
| **Progress Analytics** | 📈 | Mastery scores, review heatmaps, streak tracking, time-to-mastery |

---

## 🔄 Data Pipeline Architecture

```mermaid
flowchart TD
    A[🎬 YouTube URL] --> B[📥 Metadata & Transcript Extractor]
    B --> C{Transcript\nAvailable?}
    C -- Yes --> D[🤖 Gemini 3.5 Flash-Lite\nStructured Output]
    C -- No --> E[⚠️ Fallback: Manual\nInput / Whisper API]
    E --> D
    D --> F[📦 MindPulseAnalysis\nSchema Validation]
    F --> G[🎨 Bento Dashboard\nRender]
    F --> H[💾 Local Library\nIndexedDB Persistence]
    G --> I[👤 User Interaction\nQuiz / Flashcards / Challenges]
    H --> J[📈 Progress Analytics\nMastery & Streaks]
    I --> J
    
    style A fill:#FF6B6B,color:#fff
    style B fill:#4ECDC4,color:#fff
    style D fill:#8E75B2,color:#fff
    style F fill:#FFE66D,color:#333
    style G fill:#95E1D3,color:#333
    style H fill:#F38181,color:#fff
    style J fill:#AA96DA,color:#fff
```

---

## 📁 Repository Architecture

```
MindPulse/
├── .github/
│   └── workflows/           # CI/CD pipelines
├── public/
│   ├── icons/               # PWA icons, favicons
│   └── manifest.json        # Web App Manifest
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── process/     # POST /api/process - YouTube → Analysis
│   │   ├── library/         # /library - Saved episodes dashboard
│   │   ├── episode/[id]/    # /episode/:id - Bento dashboard view
│   │   ├── globals.css      # Tailwind v4 + CSS variables
│   │   ├── layout.tsx       # Root layout + providers
│   │   └── page.tsx         # Landing / URL input page
│   ├── components/
│   │   ├── ui/              # Atomic: Button, Card, Input, Badge, Spinne
│   │   ├── bento/           # Bento grid cells: Hook, ModelCard, Quiz, Flashcard3D, Challenge
│   │   ├── library/         # Library view: EpisodeCard, FilterBar, StatsRow
│   │   └── shared/          # Header, Footer, Toast, Modal
│   ├── lib/
│   │   ├── gemini.ts        # Google GenAI client + structured prompt
│   │   ├── youtube.ts       # Transcript fetch + metadata (no API key)
│   │   ├── storage.ts       # IndexedDB wrapper (idb)
│   │   ├── sm2.ts           # Spaced repetition algorithm
│   │   ├── utils.ts         # clsx + tailwind-merge helper
│   │   └── validation.ts    # Zod schemas for API I/O
│   ├── types/
│   │   └── mindpulse.ts     # Core interfaces (MentalModel, QuizQuestion, Flashcard, etc.)
│   └── hooks/
│       ├── useEpisode.ts    # Episode CRUD + progress
│       ├── useFlashcards.ts # SM-2 review session
│       └── useProcessing.ts # Polling / SSE for /api/process
├── .env.example             # Template (GEMINI_API_KEY)
├── .env.local               # Local dev (gitignored)
├── .gitignore
├── eslint.config.mjs
├── next.config.ts
├── package.json
├── postcss.config.mjs
├── tsconfig.json
├── CONTRIBUTING.md
├── LICENSE
└── README.md
```

---

## 🚀 Quick Start

```bash
# 1. Clone & enter
git clone https://github.com/RishiSakhija/MindPulse-.git
cd MindPulse

# 2. Install deps
npm install

# 3. Configure environment
cp .env.example .env.local
# Edit .env.local → add your GEMINI_API_KEY from https://aistudio.google.com/apikey

# 4. Run dev server
npm run dev
# → Open http://localhost:3000
```

### Production Build

```bash
npm run build   # Type-check + Next.js build
npm run start   # Production server
npm run lint    # ESLint (runs in CI)
```

---

## 🗺️ Roadmap

| Phase | Status | Focus |
|-------|--------|-------|
| **Phase 1** | ✅ **Done** | Repo init, Next.js 15 + TS + Tailwind, types, CI skeleton |
| **Phase 2** | ✅ **Done** | `/api/process` endpoint, YouTube transcript + Gemini 3.5 Flash-Lite structured output, strict JSON schema |
| **Phase 3** | ✅ **Done** | Bento Dashboard UI: Executive Hook, Mental Model cards, Active-Recall Quiz, 3D Flip Flashcards (Framer Motion), 5-min Challenges |
| **Phase 4** | ✅ **Done** | Local searchable library, progress persistence, JSON backup/restore, Docker & Vercel deployment |

---

## 🚀 Deployment & Usage Guide

### 1. Local Daily Workflow
```bash
# Start development server
npm run dev
# → Open http://localhost:3000
```
- Paste any YouTube podcast/lecture URL into the command bar
- Watch the animated pipeline extract transcript → distill mental models → generate quiz & flashcards
- Your processed episodes are automatically saved to the **Knowledge Library** (⌘K)
- Progress (quiz scores, completed challenges, mastered flashcards) persists across reloads

### 2. One-Click Cloud Deploy (Vercel)
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FRishiSakhija%2FMindPulse-.git)

1. Push this repo to your GitHub account
2. Import in Vercel → **Add Environment Variable**: `GEMINI_API_KEY` (get from [Google AI Studio](https://aistudio.google.com/apikey))
3. Deploy → Your MindPulse instance is live at `*.vercel.app`

**Required Environment Variable:**
| Key | Value | Description |
|-----|-------|-------------|
| `GEMINI_API_KEY` | `your_key_here` | Google Gemini API key for AI analysis |

### 3. Docker Self-Hosted Run
```bash
# Build image
docker build -t mindpulse .

# Run container (loads .env.local for GEMINI_API_KEY)
docker run -d \
  --name mindpulse \
  -p 3000:3000 \
  --env-file .env.local \
  mindpulse

# Or with explicit env var
docker run -d \
  --name mindpulse \
  -p 3000:3000 \
  -e GEMINI_API_KEY=your_key_here \
  mindpulse

# Access at http://localhost:3000
```

**Production notes:**
- Uses multi-stage build (Node 20 Alpine) for minimal image size (~150MB)
- Runs as non-root user (`nextjs:nodejs`)
- Standalone output for fast cold starts
- Health check on `/api/process` endpoint

---

## 🤝 Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines on:
- Branch naming & commit conventions (Conventional Commits)
- PR checklist (type-check, lint, build, tests)
- Code style (ESLint + Prettier via `eslint.config.mjs`)
- Component architecture (Atomic Design + Server Components first)

---

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.

---

<div align="center">

**Built with curiosity & craft by [Rishi Sakhija](https://github.com/RishiSakhija)**

⭐ Star this repo if MindPulse helps you learn faster!

</div>