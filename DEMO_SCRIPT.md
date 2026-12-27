# NovaClinic AI — 2-Minute Demo Video Script

Total: ~120 seconds. Screen recording at 1440×900, English UI.
Keep the mouse moving slowly; pause 1s after each agent action.

| Time | Screen | Narration / action |
|---|---|---|
| 0:00–0:10 | Home (Live Demo), idle | "Clinics lose money when patients no-show. NovaClinic AI stops that *before* it happens — with three agents that watch the schedule, talk to patients, and refill empty slots. Watch a live day at Nova Dental Clinic." |
| 0:10–0:22 | Click **Run scenario** → Step 1 (risk panel appears) | "The Protection Agent scores every appointment. Ahmed's 6 PM filling is high risk — 75 out of 100. You can see exactly why: not confirmed, two past no-shows, a late cancellation." |
| 0:22–0:32 | Step 2 — confirmation request lands in Ahmed's chat | "So it messages Ahmed 24 hours ahead and asks him to confirm." |
| 0:32–0:42 | Step 3 — Ahmed replies "I can't make it tomorrow" | "Ahmed cancels. The Communication Agent classifies the intent — Gemini, with a local fallback that always works." |
| 0:42–0:52 | Step 4 — slot visibly turns "Open" on the clinic board | "That 6 PM slot just became empty revenue — 900 Egyptian pounds at risk." |
| 0:52–1:08 | Step 5 — waitlist ranking with score bars + excluded list | "The Recovery Agent immediately ranks the waiting list. Hard filters first — Youssef's root canal needs 90 minutes, Dina has a clashing appointment. Then scoring: urgency, waiting time, reliability, fast responder. Mohamed is first — 90 out of 100, fully explainable." |
| 1:08–1:20 | Step 6 + 7 — hold countdown, offer sent to Mohamed | "The slot is locked for Mohamed for two minutes — it can never be offered to anyone else meanwhile — and the offer lands in his chat." |
| 1:20–1:32 | Step 8 — Mohamed accepts; board shows "Slot filled", 700 EGP recovered | "He accepts. Slot filled. Seven hundred pounds recovered — not a statistic, a real booking, logged end to end." |
| 1:32–1:44 | **AI Operations** page: activity feed → staff tasks → audit log search | "Every decision is in the audit log — inputs, decision, reason, result. Sensitive cases like a patient saying 'my face is swollen' never get AI medical advice — they go to staff with a task, human-in-the-loop." |
| 1:44–1:54 | **Overview** page: KPIs + charts | "Over 30 simulated days: fewer no-shows, recovered slots, staff hours saved. All clearly marked as simulated." |
| 1:54–2:00 | Home again → toggle to **العربية** (whole UI flips to RTL Arabic) → back | "And the whole platform speaks Egyptian Arabic — RTL, including the patient chats. NovaClinic AI: revenue protected before it's lost." |

## Backup answers for likely judge questions

- **"Is the AI deciding who gets the slot?"** No — a deterministic, unit-tested
  scoring function does. Gemini only classifies message intent.
- **"What if nobody accepts?"** The hold expires, the agent offers the next
  candidate; when the list runs out it creates a staff task. Show the
  "Simulate no reply / Decline" buttons under the hold countdown.
- **"Can it double-book?"** No — a held or booked slot can never be re-offered.
  Ask me to rapid-click and check the audit log.
- **"Does it hallucinate answers?"** Patient replies are fixed templates;
  the model never writes patient-facing text.
- **"What's real vs. simulated?"** The agents, engines and flows are the real
  product logic; the clinic data is simulated in the browser, labeled as such.
