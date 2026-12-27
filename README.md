# NovaClinic AI — Autonomous Clinic Operations Platform

**Mission: prevent clinic revenue loss before it happens.**

NovaClinic AI is a competition demo of an autonomous dental-clinic operations
platform. Three cooperating AI agents protect appointments, recover freed
slots and answer patients — with a reason for **every** decision, a full audit
log, and human-in-the-loop escalation for sensitive cases.

Demo clinic: **Nova Dental Clinic** (fictional, Egypt) · Currency: EGP ·
Everything runs in your browser with simulated data — no database, no login.

---

## What the three agents do

| Agent | Job |
|---|---|
| **Appointment Protection Agent** | Scores every appointment for no-show risk (deterministic 0–100 points) and sends confirmation requests to high-risk patients. |
| **Smart Slot Recovery Agent** | When a slot frees up, it hard-filters the waitlist (availability, duration, clashes, prior declines), ranks survivors (urgency 40 · waiting 25 · reliability 25 · fast responder 10), holds the slot with a 2-minute countdown and books the winner. **Never double-books.** |
| **Patient Communication Agent** | Understands patient replies (English, Egyptian Arabic, Franco-Arabic), answers from fixed bilingual templates, and hands medical/complaint/unclear cases to staff with a task queue. |

The **Gemini API** is used only to classify the intent of a patient message
(9 intents, strict JSON). Without a key — or on any timeout/error — the app
silently falls back to a local keyword classifier, so the demo **always** works.

## Pages

- **Live Demo** (home) — scripted 8-step scenario with step captions, or
  "Try it yourself" free-play chats; desktop shows two patient phones + the
  live clinic board, mobile uses three tabs with unread badges.
- **Overview** — 6 KPI cards, 30-day charts, high-risk alerts.
- **Appointments** — filters, live risk badges, details drawer with
  agent actions (send confirmation / cancel).
- **AI Operations** — agent cards, activity feed, staff task queue with
  Approve/Resolve, searchable audit log of every decision.
- **Slot Recovery** — open slot state, ranked candidates with score
  breakdowns, excluded candidates with reasons, hold countdown, outcome.
- **Patients · AI Reception · Reports** (with CSV export) — plus a Roadmap
  section clearly marked **future work** (ML no-show prediction, WhatsApp,
  clinic-system integrations — not built).

Arabic/English toggle in the header switches the whole UI to RTL Egyptian
Arabic (remembered across visits; does not reset the demo).

---

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
```

Optional: copy `.env.example` to `.env` and add a `GEMINI_API_KEY`.
Without it everything still works (local classifier fallback).

```bash
npm test           # 30 unit tests (risk engine, waitlist engine, classifier)
npm run build      # production build, zero type errors
```

## Deploy to Vercel (no command line needed)

1. Push this folder to a GitHub repository.
2. Go to [vercel.com/new](https://vercel.com/new) and **Import** the repository.
3. Framework preset: **Next.js** (auto-detected). Leave build settings default.
4. (Optional) Under **Environment Variables**, add `GEMINI_API_KEY`
   (and optionally `GEMINI_MODEL`) for Production and Preview.
   Skip this — the demo still runs fine without it.
5. Click **Deploy**. You get a public HTTPS URL you can share with judges.

To update: push to GitHub → Vercel redeploys automatically.

## Safety & honesty notes (for judges)

- The risk score is an **operational risk indicator, not a statistical
  probability** — labeled as such wherever it appears.
- Patient-facing replies are **fixed bilingual templates**, never LLM free text.
- Medical messages get **no medical advice** — the agent tells the patient
  staff will call, urgent symptoms need immediate care, and creates a task.
- Prompt-injection safe: patient text is classified as data, never obeyed.
- All data is simulated and lives in `sessionStorage` only; **Reset demo**
  restores the original clinic.
- Roadmap items are future work and not part of this build.

## Tech

Next.js 16 (App Router) · TypeScript (strict) · Tailwind CSS 4 · Zustand ·
Recharts · lucide-react · `@google/genai` (server-only) · Vitest.

Decisions (risk scoring, waitlist ranking) are **deterministic pure functions**
in `lib/engine/` with unit tests — Gemini never decides who gets a slot.
