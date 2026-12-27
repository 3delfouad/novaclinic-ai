"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { buildSeed, MAIN_SLOT_ID, AHMED_ID, MOHAMED_ID, nextId } from "./engine/seed";
import { scoreNoShowRisk } from "./engine/risk";
import { rankWaitlist } from "./engine/waitlist";
import { template, type TemplateKey } from "./templates";
import type {
  ActivityEntry,
  AgentId,
  Appointment,
  AuditEntry,
  ChatMessage,
  HistoryDay,
  Intent,
  InterpretResult,
  Kpis,
  Lang,
  QuickReply,
  ScenarioState,
  StaffTask,
  Treatment,
  WaitlistEntry,
  WaitlistResult,
} from "./engine/types";

// ─── Safe sessionStorage adapter (never throws) ──────────────────────────────
function safeStorage(): Storage {
  const mem = new Map<string, string>();
  const noop = {
    getItem: (k: string) => (typeof window !== "undefined" ? null : null),
    setItem: () => {},
    removeItem: () => {},
  } as unknown as Storage;
  try {
    if (typeof window === "undefined") return noop;
    return window.sessionStorage;
  } catch {
    return noop;
  }
}

export interface RecoveryState {
  slotId: string;
  start: string;
  durationMin: number;
  status: "open" | "held" | "booked" | "manual";
  candidateEntryId?: string;
  holdExpiresAt?: number;
  ranking?: WaitlistResult;
  offeredTo: string[];
  attempts: number;
  bookedBy?: { patientId: string; name: string; nameAr: string; treatment: string; price: number };
}

export interface ToastItem {
  id: string;
  time: number;
  text: string;
  textAr: string;
  tab: "ahmed" | "mohamed" | "clinic";
}

interface Bi { en: string; ar: string }

export interface DemoStore {
  hydrated: boolean;
  lang: Lang;
  appointments: Appointment[];
  waitlist: WaitlistEntry[];
  chats: Record<string, ChatMessage[]>;
  auditLog: AuditEntry[];
  activities: ActivityEntry[];
  tasks: StaffTask[];
  history: HistoryDay[];
  recovery: RecoveryState | null;
  activeOffer: { patientId: string; entryId: string; sentAt: number } | null;
  activeTab: "ahmed" | "mohamed" | "clinic";
  live: {
    offersSent: number;
    offersAccepted: number;
    revenueRecovered: number;
    slotsRecovered: number;
  };
  responseTimes: number[]; // seconds
  riskRevealed: boolean;
  unclearCounts: Record<string, number>;
  scenario: ScenarioState;
  unread: Record<string, number>;
  toasts: ToastItem[];

  // actions
  setLang: (l: Lang) => void;
  setHydrated: (v: boolean) => void;
  setActiveTab: (tab: "ahmed" | "mohamed" | "clinic") => void;
  reset: () => void;
  dismissToast: (id: string) => void;
  markRead: (tab: string) => void;

  sendPatientText: (patientId: string, text: string, forcedIntent?: Intent, phase?: string) => Promise<void>;
  handleIntent: (patientId: string, intent: Intent, sourceText: string) => void;
  expireHold: (reason: "no_reply" | "timeout") => void;
  simulateNoReply: () => void;
  approveTask: (id: string) => void;
  resolveTask: (id: string) => void;
  requestConfirmation: (patientId: string) => void;
  staffCancel: (patientId: string) => void;
  simulateAccept: () => void;
  simulateDecline: () => void;

  scenarioStart: () => void;
  scenarioPause: () => void;
  scenarioResume: () => void;
  scenarioNext: () => void;
  scenarioStop: () => void;
  enterSandbox: () => void;
  runScenarioStep: (step: number) => void;
}

// ─── helpers ────────────────────────────────────────────────────────────────

const NOW = () => Date.now();

function computeRisk(apt: Appointment) {
  return scoreNoShowRisk({
    confirmed: apt.confirmed,
    noShows: apt.noShows,
    lateCancellations: apt.lateCancellations,
    bookedDaysAgo: apt.bookedDaysAgo,
    firstVisit: apt.firstVisit,
  });
}

export { computeRisk };

function mkAudit(
  agent: AgentId | "staff",
  event: AuditEntry["event"],
  b: { inputs: Bi; decision: Bi; reason: Bi; result: Bi }
): AuditEntry {
  return {
    id: nextId("aud"),
    time: NOW(),
    agent,
    event,
    inputs: b.inputs.en,
    decision: b.decision.en,
    reason: b.reason.en,
    result: b.result.en,
    inputsAr: b.inputs.ar,
    decisionAr: b.decision.ar,
    reasonAr: b.reason.ar,
    resultAr: b.result.ar,
  };
}

const PATIENT_NAMES: Record<string, { en: string; ar: string }> = {
  [AHMED_ID]: { en: "Ahmed Hassan", ar: "أحمد حسن" },
  [MOHAMED_ID]: { en: "Mohamed Sherif", ar: "محمد شريف" },
};
function patientName(id: string): Bi {
  return (
    PATIENT_NAMES[id] ?? { en: "the patient", ar: "المريض" }
  );
}

// Arabic labels for treatments, used in patient-facing templates
const TR_AR: Record<string, string> = {
  filling: "حشو",
  cleaning: "تنظيف",
  checkup: "فحص",
  root_canal: "علاج جذور",
  extraction: "خلع",
  whitening: "تبييض",
};

function hasClashFactory(appointments: Appointment[]) {
  return (patientId: string, start: string, durationMin: number) =>
    appointments.some(
      (a) =>
        a.patientId === patientId &&
        (a.status === "booked" || a.status === "confirmed") &&
        new Date(a.start).getTime() < new Date(start).getTime() + durationMin * 60_000 &&
        new Date(start).getTime() < new Date(a.start).getTime() + a.durationMin * 60_000
    );
}

const QR_CONFIRM: QuickReply = { label: "Yes, I'll be there", labelAr: "أيوة، هاجي", intent: "confirm", text: "Yes, I'll be there" };
const QR_CANCEL: QuickReply = { label: "I can't make it", labelAr: "مش هقدر أجي", intent: "cancel", text: "I can't make it tomorrow, sorry." };
const QR_ACCEPT: QuickReply = { label: "Accept", labelAr: "أقبل", intent: "accept", text: "I accept the slot" };
const QR_DECLINE: QuickReply = { label: "Decline", labelAr: "مش عايز", intent: "decline", text: "No thanks, I'll pass this time." };

const HOLD_MS = 2 * 60 * 1000;

// ─── Initial state ───────────────────────────────────────────────────────────

function freshSeed() {
  const s = buildSeed();
  return {
    appointments: s.appointments,
    waitlist: s.waitlist,
    chats: s.chats,
    auditLog: s.auditLog,
    activities: s.activities,
    tasks: s.tasks,
    history: s.history,
    recovery: null as RecoveryState | null,
    activeOffer: null,
    live: { offersSent: 0, offersAccepted: 0, revenueRecovered: 0, slotsRecovered: 0 },
    responseTimes: [420, 380, 510, 600, 450, 700, 320],
    riskRevealed: false,
    unclearCounts: {},
  };
}

const initialScenario: ScenarioState = { running: false, paused: false, step: 0, mode: "idle" };

// ─── Store ──────────────────────────────────────────────────────────────────

export const useDemo = create<DemoStore>()(
  persist(
    (set, get) => {
      // Internal mutators — each returns the partial state to merge
      function pushChat(patientId: string, msg: ChatMessage) {
        const chats = { ...get().chats };
        chats[patientId] = [...(chats[patientId] ?? []), msg];
        return { chats };
      }

      function pushAudit(entries: AuditEntry[]) {
        set({ auditLog: [...get().auditLog, ...entries] });
      }

      function pushActivity(agent: ActivityEntry["agent"], text: Bi) {
        const a: ActivityEntry = { id: nextId("act"), time: NOW(), agent, text: text.en, textAr: text.ar };
        set({ activities: [...get().activities, a] });
      }

      function pushToast(text: Bi, tab: ToastItem["tab"]) {
        const t: ToastItem = { id: nextId("tst"), time: NOW(), text: text.en, textAr: text.ar, tab };
        set({ toasts: [...get().toasts.slice(-4), t] });
        // badge every tab that is not currently active — judge sees it in another tab
        const unread = { ...get().unread };
        const activeTab = get().activeTab ?? "clinic";
        for (const key of ["ahmed", "mohamed", "clinic"]) {
          if (key !== activeTab) unread[key] = (unread[key] ?? 0) + 1;
        }
        set({ unread });
      }

      function clinicReply(patientId: string, key: TemplateKey, vars: Record<string, string | number | undefined>, quickReplies?: QuickReply[], intent?: Intent) {
        const { lang } = get();
        const v: Record<string, string | number | undefined> = { ...vars };
        if (v.name !== undefined && v.nameAr === undefined) {
          v.nameAr = patientName(patientId).ar.split(" ")[0];
        }
        const text = template(key, lang, v as never);
        const textAr = template(key, "ar", v as never);
        set(pushChat(patientId, { id: nextId("msg"), side: "clinic", text, textAr, time: NOW(), quickReplies, intent }));
        pushToast({ en: text.slice(0, 80), ar: textAr.slice(0, 80) }, patientId === AHMED_ID ? "ahmed" : patientId === MOHAMED_ID ? "mohamed" : "clinic");
      }

      function myFutureAppointment(patientId: string): Appointment | undefined {
        const now = NOW();
        return get().appointments.find(
          (a) => a.patientId === patientId && (a.status === "booked" || a.status === "confirmed") && new Date(a.start).getTime() > now
        );
      }

      function fmtTime(iso: string): string {
        const { lang } = get();
        const d = new Date(iso);
        return lang === "ar"
          ? d.toLocaleTimeString("ar-EG", { hour: "numeric", minute: "2-digit" })
          : d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
      }

      // Patient-facing replies always store BOTH locale formats of the time,
      // so the chat stays correct whichever language the judge switches to.
      function timeVars(iso: string): { time: string; timeAr: string } {
        const d = new Date(iso);
        return {
          time: d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }),
          timeAr: d.toLocaleTimeString("ar-EG", { hour: "numeric", minute: "2-digit" }),
        };
      }

      // ── Recovery engine (Smart Slot Recovery Agent) ──
      function createRecovery(slot: { slotId: string; start: string; durationMin: number }) {
        const st = get();
        if (st.recovery && (st.recovery.status === "held" || st.recovery.status === "booked")) return; // double-booking guard
        const recovery: RecoveryState = {
          ...slot,
          status: "open",
          offeredTo: st.recovery?.offeredTo ?? [],
          attempts: 0,
        };
        set({ recovery });
      }

      function rankRecovery() {
        const st = get();
        const rec = st.recovery;
        if (!rec || rec.status === "booked" || rec.status === "manual") return;
        const result = rankWaitlist(
          st.waitlist,
          { slotId: rec.slotId, start: rec.start, durationMin: rec.durationMin },
          hasClashFactory(st.appointments)
        );
        set({ recovery: { ...get().recovery!, ranking: result } });
        pushAudit([
          mkAudit("recovery", "waitlist_ranked", {
            inputs: { en: `Freed slot ${fmtTime(rec.start)} · pool of ${st.waitlist.length} waitlist patients`, ar: `المعاد الفاضي ${fmtTime(rec.start)} · ${st.waitlist.length} مريض على القايمة` },
            decision: { en: `Hard filters: ${result.ranked.length} passed, ${result.excluded.length} excluded`, ar: `التصفية الصارمة: ${result.ranked.length} نجحوا، ${result.excluded.length} استُبعدوا` },
            reason: { en: "Urgency 40 pts · waiting time 25 pts · reliability 25 pts · fast responder 10 pts", ar: "الاستعجال ٤٠ نقطة · مدة الانتظار ٢٥ نقطة · الالتزام ٢٥ نقطة · سرعة الرد ١٠ نقاط" },
            result: { en: result.ranked[0] ? `Top candidate: ${result.ranked[0].entry.name} (${result.ranked[0].score}/100)` : "No eligible candidate", ar: result.ranked[0] ? `الأول: ${result.ranked[0].entry.name} (${result.ranked[0].score}/١٠٠)` : "لا يوجد مرشح صالح" },
          }),
        ]);
      }

      function escalateNoCandidates() {
        const task: StaffTask = {
          id: nextId("task"),
          createdAt: NOW(),
          title: "Fill open slot manually — no waitlist match",
          titleAr: "شغل المعاد الفاضي يدوياً — لا يوجد مرشح مناسب",
          detail: "The Recovery Agent could not find an eligible waitlist candidate for the open slot. A staff member should call patients on the manual backup list.",
          detailAr: "لم يجد وكيل الاسترداد مرشحاً مناسباً من قايمة الانتظار للمعاد الفاضي. يحتاج موظف الاتصال بالمرضى في القايمة الاحتياطية.",
          patientName: "—", patientNameAr: "—",
          kind: "no_candidates", status: "open", handledByAgent: "recovery",
        };
        set({
          recovery: { ...get().recovery!, status: "manual" },
          tasks: [...get().tasks, task],
        });
        pushAudit([
          mkAudit("recovery", "staff_task_created", {
            inputs: { en: "Open slot with empty eligible pool", ar: "معاد فاضي بدون مرشحين صالحين" },
            decision: { en: "Escalate to staff", ar: "تحويل المهمة للموظفين" },
            reason: { en: "All waitlist candidates are excluded (duration / availability / clash / declined)", ar: "كل المرشحين مستبعدون (مدة / توفر / تعارض / رفض)" },
            result: { en: "Manual booking task created", ar: "تم إنشاء مهمة حجز يدوي" },
          }),
        ]);
        pushActivity("recovery", { en: "No eligible candidate — task created for staff", ar: "لا يوجد مرشح صالح — تم إنشاء مهمة للموظفين" });
        pushToast({ en: "No eligible candidate — staff task created", ar: "لا يوجد مرشح صالح — تم إنشاء مهمة للموظفين" }, "clinic");
      }

      function holdTopCandidate(): boolean {
        const st = get();
        const rec = st.recovery;
        if (!rec || rec.status === "held" || rec.status === "booked" || rec.status === "manual") return false;
        const ranking = rec.ranking;
        if (!ranking || ranking.ranked.length === 0) {
          escalateNoCandidates();
          return false;
        }
        // Never offer the same slot twice to a patient who already got it
        // (declined → excluded by the hard filter; no-reply → skipped here)
        const top = ranking.ranked.find((c) => !(rec.offeredTo ?? []).includes(c.entry.id));
        if (!top) {
          escalateNoCandidates();
          return false;
        }
        set({
          recovery: {
            ...get().recovery!,
            status: "held",
            candidateEntryId: top.entry.id,
            holdExpiresAt: NOW() + HOLD_MS,
          },
        });
        pushAudit([
          mkAudit("recovery", "hold_placed", {
            inputs: { en: `Candidate ${top.entry.name} (${top.score}/100)`, ar: `المرشح ${top.entry.name} (${top.score}/١٠٠)` },
            decision: { en: "Hold slot for 2 minutes", ar: "حجز مؤقت للمعاد لدقيقتين" },
            reason: { en: `Top score: ${top.breakdown.map((b) => `${b.label} ${b.points}`).join(", ")}`, ar: `أعلى نتيجة: ${top.breakdown.map((b) => `${b.labelAr} ${b.points}`).join("، ")}` },
            result: { en: "Slot locked for this candidate — cannot be offered to anyone else", ar: "المعاد مقفول لهذا المرشح — لا يمكن عرضه على حد تاني" },
          }),
        ]);
        pushActivity("recovery", {
          en: `Slot held for ${top.entry.name} (${top.score}/100) — 2:00 countdown`,
          ar: `المعاد محجوز مؤقتاً لـ ${top.entry.name} (${top.score}/١٠٠) — عداد دقيقتين`,
        });
        pushToast({ en: `Slot held for ${top.entry.name} — 2:00 countdown`, ar: `المعاد محجوز مؤقتاً لـ ${top.entry.name} — عداد دقيقتين` }, "clinic");
        return true;
      }

      function sendOfferToCandidate(): boolean {
        const st = get();
        const rec = st.recovery;
        if (!rec || !rec.candidateEntryId || rec.status !== "held") return false;
        const entry = st.waitlist.find((w) => w.id === rec.candidateEntryId);
        if (!entry) return false;
        if (rec.offeredTo.includes(entry.id)) return false; // never double-offer
        const offerVars = {
          name: entry.name.split(" ")[0],
          nameAr: entry.nameAr.split(" ")[0],
          treatment: entry.treatment.replace("_", " "),
          treatmentAr: entry.treatment === "filling" ? "حشو" : entry.treatment === "cleaning" ? "تنظيف" : entry.treatment === "checkup" ? "فحص" : "علاج",
          ...timeVars(rec.start),
          price: entry.price,
          days: entry.daysWaiting,
        };
        set({
          activeOffer: { patientId: entry.patientId, entryId: entry.id, sentAt: NOW() },
          live: { ...get().live, offersSent: get().live.offersSent + 1 },
          recovery: { ...get().recovery!, offeredTo: [...get().recovery!.offeredTo, entry.id] },
        });
        clinicReply(entry.patientId, "offer", offerVars, [QR_ACCEPT, QR_DECLINE]);
        pushAudit([
          mkAudit("recovery", "offer_sent", {
            inputs: { en: `Offer: ${entry.name} · ${entry.treatment.replace("_", " ")} · ${fmtTime(rec.start)}`, ar: `العرض: ${entry.name} · ${fmtTime(rec.start)}` },
            decision: { en: "Send slot offer with 2-minute hold", ar: "إرسال العرض مع حجز مؤقت لدقيقتين" },
            reason: { en: "Highest ranked candidate", ar: "أعلى مرشح في الترتيب" },
            result: { en: "Offer delivered in chat", ar: "تم إرسال العرض في المحادثة" },
          }),
        ]);
        pushActivity("recovery", { en: `Offer sent to ${entry.name}`, ar: `تم إرسال العرض لـ ${entry.name}` });
        return true;
      }

      function offerNextCandidate() {
        const st = get();
        const rec = st.recovery;
        if (!rec || rec.status === "booked" || rec.status === "manual" || rec.status === "held") return;
        rankRecovery(); // always re-rank: declined slots / clashes change between attempts
        const held = holdTopCandidate();
        if (held) sendOfferToCandidate();
      }

      function releaseHold(cause: "decline" | "no_reply" | "timeout") {
        const st = get();
        const rec = st.recovery;
        if (!rec || rec.status !== "held" || !rec.candidateEntryId) return;
        const entry = st.waitlist.find((w) => w.id === rec.candidateEntryId);
        const causeText =
          cause === "decline"
            ? { en: "Candidate declined the offer", ar: "المرشح رفض العرض" }
            : { en: "No reply within the hold window", ar: "لم يرد خلال فترة الحجز المؤقت" };
        pushAudit([
          mkAudit("recovery", "hold_released", {
            inputs: { en: entry ? `${entry.name} · hold expired` : "hold", ar: entry ? `${entry.name} · انتهى الحجز المؤقت` : "—" },
            decision: { en: "Release hold, re-rank, offer next candidate", ar: "إلغاء الحجز، إعادة الترتيب، وعرض المعاد على المرشح التالي" },
            reason: causeText,
            result: { en: "Slot open again — no double booking", ar: "المعاد فاضٍ من جديد — بدون حجز مزدوج" },
          }),
        ]);
        // If declined → mark this slot as declined by that entry
        if (cause === "decline" && entry) {
          set({
            waitlist: st.waitlist.map((w) =>
              w.id === entry.id ? { ...w, declinedSlots: [...w.declinedSlots, rec.slotId] } : w
            ),
          });
        }
        const activeOffer = get().activeOffer;
        if (activeOffer && entry && activeOffer.entryId === entry.id) {
          set({ activeOffer: null });
          if (cause === "decline") {
            clinicReply(entry.patientId, "declineAck", { name: entry.name.split(" ")[0], nameAr: entry.nameAr.split(" ")[0] });
          } else {
            clinicReply(entry.patientId, "offerExpired", { name: entry.name.split(" ")[0], nameAr: entry.nameAr.split(" ")[0], ...timeVars(rec.start) });
          }
        }
        set({
          recovery: { ...get().recovery!, status: "open", candidateEntryId: undefined, holdExpiresAt: undefined, attempts: get().recovery!.attempts + 1 },
        });
        pushActivity("recovery", {
          en: cause === "decline" ? "Candidate declined — offering to next in line" : "No reply — hold released, offering next in line",
          ar: cause === "decline" ? "المرشح رفض — جاري العرض على التالي" : "لا رد — تم إلغاء الحجز، جاري العرض على التالي",
        });
        offerNextCandidate();
      }

      function acceptOfferBy(patientId: string): boolean {
        const st = get();
        const rec = st.recovery;
        const offer = st.activeOffer;
        if (!rec || !offer || offer.patientId !== patientId) return false;
        if (rec.status !== "held") return false; // only a held slot can be accepted — no double booking
        if ((rec.holdExpiresAt ?? 0) < NOW()) { // expired but UI missed it
          releaseHold("timeout");
          return false;
        }
        const entry = st.waitlist.find((w) => w.id === offer.entryId);
        if (!entry) return false;

        // Book it — full double-booking guard
        const bookedAppt: Appointment = {
          id: `rec-${rec.slotId}`,
          patientId: entry.patientId,
          patientName: entry.name,
          patientNameAr: entry.nameAr,
          treatment: entry.treatment,
          start: rec.start,
          durationMin: rec.durationMin,
          price: entry.price,
          status: "booked",
          confirmed: true,
          bookedDaysAgo: 0,
          firstVisit: false,
          noShows: entry.noShows,
          lateCancellations: 0,
        };
        const revenue = entry.price;
        set({
          appointments: [...st.appointments, bookedAppt],
          waitlist: st.waitlist.filter((w) => w.id !== entry.id),
          recovery: {
            ...rec,
            status: "booked",
            bookedBy: { patientId: entry.patientId, name: entry.name, nameAr: entry.nameAr, treatment: entry.treatment, price: entry.price },
            holdExpiresAt: undefined,
          },
          activeOffer: null,
          live: {
            ...st.live,
            offersAccepted: st.live.offersAccepted + 1,
            slotsRecovered: st.live.slotsRecovered + 1,
            revenueRecovered: st.live.revenueRecovered + revenue,
          },
        });
        clinicReply(patientId, "offerBooked", { name: entry.name.split(" ")[0], nameAr: entry.nameAr.split(" ")[0], treatment: entry.treatment.replace("_", " "), treatmentAr: entry.treatment === "filling" ? "حشو" : "علاج", ...timeVars(rec.start) });
        pushAudit([
          mkAudit("recovery", "slot_booked", {
            inputs: { en: `${entry.name} accepted the ${fmtTime(rec.start)} slot`, ar: `${entry.name} قبل معاد ${fmtTime(rec.start)}` },
            decision: { en: "Book slot to candidate", ar: "حجز المعاد للمرشح" },
            reason: { en: "Acceptance received while hold active", ar: "تم استلام القبول أثناء الحجز المؤقت" },
            result: { en: `Booked. Revenue recovered (projected): ${revenue.toLocaleString("en-US")} EGP`, ar: `تم الحجز. الإيراد المسترد (تقديري): ${revenue.toLocaleString("ar-EG")} جنيه` },
          }),
        ]);
        pushActivity("recovery", {
          en: `${entry.name} accepted — slot filled, ${revenue.toLocaleString("en-US")} EGP recovered (projected)`,
          ar: `${entry.name} قبل — المعاد اتفعل، استرداد ${revenue.toLocaleString("ar-EG")} جنيه (تقديري)`,
        });
        pushToast({ en: `Slot filled by ${entry.name} — ${revenue} EGP recovered (projected)`, ar: `المعاد اتفعل بـ ${entry.name} — استرداد ${revenue.toLocaleString("ar-EG")} جنيه (تقديري)` }, "clinic");
        return true;
      }

      function cancelAppointmentBy(patientId: string, autoRecovery = true) {
        const st = get();
        const apt = myFutureAppointment(patientId);
        if (!apt) {
          const onWaitlist = st.waitlist.some((w) => w.patientId === patientId);
          if (onWaitlist) {
            clinicReply(patientId, "waitlistInfo", { name: patientName(patientId).en.split(" ")[0] });
          } else {
            clinicReply(patientId, "alreadyCancelled", { name: patientName(patientId).en.split(" ")[0] });
          }
          return;
        }
        set({
          appointments: st.appointments.map((a) =>
            a.id === apt.id ? { ...a, status: "cancelled" as const, confirmed: false } : a
          ),
        });
        pushAudit([
          mkAudit("communication", "appointment_cancelled", {
            inputs: { en: `${apt.patientName} · ${apt.treatment.replace("_", " ")} · ${fmtTime(apt.start)}`, ar: `${apt.patientNameAr} · ${fmtTime(apt.start)}` },
            decision: { en: "Cancel appointment, free the slot", ar: "إلغاء الميعاد وتفريغ المعاد" },
            reason: { en: "Patient explicitly said they cannot come", ar: "المريض قال بوضوح إنه مش هيقدر يحضر" },
            result: { en: `Slot ${fmtTime(apt.start)} is now open — Recovery Agent notified`, ar: `معاد ${fmtTime(apt.start)} بقى فاضٍ — تم إبلاغ وكيل الاسترداد` },
          }),
        ]);
        pushActivity("communication", { en: `Appointment cancelled — slot ${fmtTime(apt.start)} freed`, ar: `الميعاد اتلغي — معاد ${fmtTime(apt.start)} فضي` });
        pushToast({ en: `Slot ${fmtTime(apt.start)} freed`, ar: `معاد ${fmtTime(apt.start)} فضي` }, "clinic");
        clinicReply(patientId, "cancelAck", {
          name: patientName(patientId).en.split(" ")[0],
          treatment: apt.treatment.replace("_", " "),
          treatmentAr: TR_AR[apt.treatment] ?? apt.treatment,
          ...timeVars(apt.start),
        });
        // Recovery Agent detects the freed slot
        createRecovery({ slotId: apt.id, start: apt.start, durationMin: apt.durationMin });
        if (autoRecovery) {
          rankRecovery();
          const held = holdTopCandidate();
          if (held) sendOfferToCandidate();
        }
      }

      function createTask(kind: StaffTask["kind"], patientId: string, title: Bi, detail: Bi, agent: AgentId) {
        const pn = patientName(patientId);
        const task: StaffTask = {
          id: nextId("task"),
          createdAt: NOW(),
          title: title.en,
          titleAr: title.ar,
          detail: detail.en,
          detailAr: detail.ar,
          patientName: pn.en,
          patientNameAr: pn.ar,
          kind,
          status: "open",
          handledByAgent: agent,
        };
        set({ tasks: [...get().tasks, task] });
        pushAudit([
          mkAudit(agent, "staff_task_created", {
            inputs: { en: `${pn.en} · message flagged for staff`, ar: `${pn.ar} · رسالة محتاجة تدخل بشري` },
            decision: { en: "Create staff task (human-in-the-loop)", ar: "إنشاء مهمة للموظفين (تدخل بشري)" },
            reason: { en: title.en, ar: title.ar },
            result: { en: "Task queued for clinic staff", ar: "المهمة في طابور موظفين العيادة" },
          }),
        ]);
        pushActivity(agent, { en: `Staff task created: ${title.en}`, ar: `تم إنشاء مهمة للموظفين: ${title.ar}` });
        pushToast({ en: `Staff task created: ${title.en}`, ar: `مهمة للموظفين: ${title.ar}` }, "clinic");
      }

      return {
        ...freshSeed(),
        hydrated: false,
        lang: "en",
        activeTab: "clinic",
        scenario: initialScenario,
        unread: {},
        toasts: [],

        setLang: (l) => {
          set({ lang: l });
          try {
            if (typeof window !== "undefined") window.localStorage.setItem("novaclinic-lang", l);
          } catch { /* ignore */ }
          try {
            if (typeof window !== "undefined") {
              document.documentElement.lang = l;
              document.documentElement.dir = l === "ar" ? "rtl" : "ltr";
            }
          } catch { /* ignore */ }
        },

        setHydrated: (v) => set({ hydrated: v }),
        setActiveTab: (tab) => {
          set({ activeTab: tab, unread: { ...get().unread, [tab]: 0 } });
        },

        reset: () => {
          set({
            ...freshSeed(),
            scenario: initialScenario,
            unread: {},
            toasts: [],
          });
          pushToast({ en: "Demo reset — fresh clinic data", ar: "تمت إعادة تعيين العرض — بيانات جديدة" }, "clinic");
        },

        dismissToast: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
        markRead: (tab) => set({ unread: { ...get().unread, [tab]: 0 } }),

        // ── Patient message intake ──
        sendPatientText: async (patientId, text, forcedIntent, phase) => {
          const trimmed = text.slice(0, 300);
          const t1 = NOW();
          set(pushChat(patientId, { id: nextId("msg"), side: "patient", text: trimmed, time: t1 }));
          pushToast({ en: `${patientName(patientId).en}: ${trimmed.slice(0, 60)}`, ar: `${patientName(patientId).ar}: ${trimmed.slice(0, 60)}` }, patientId === AHMED_ID ? "ahmed" : "mohamed");

          let result: InterpretResult;
          if (forcedIntent) {
            result = { intent: forcedIntent, confidence: 1, language: get().lang };
          } else {
            try {
              const res = await fetch("/api/interpret", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ message: trimmed, phase: phase ?? inferPhase(get(), patientId) }),
              });
              result = (await res.json()) as InterpretResult;
            } catch {
              result = { intent: "unclear", confidence: 0.3, language: get().lang };
            }
          }
          // Record agent response time
          const secs = Math.max(3, Math.round((NOW() - t1) / 1000));
          set({ responseTimes: [...get().responseTimes, secs] });

          pushAudit([
            mkAudit("communication", "message_received", {
              inputs: { en: `${patientName(patientId).en} sent: "${trimmed}"`, ar: `${patientName(patientId).ar} أرسل: "${trimmed}"` },
              decision: { en: "Classify intent", ar: "تصنيف نية الرسالة" },
              reason: { en: "Every message is classified before any action", ar: "كل رسالة بتتصنف قبل أي إجراء" },
              result: { en: `Intent: ${result.intent} (confidence ${(result.confidence * 100).toFixed(0)}%)`, ar: `النية: ${result.intent} (ثقة ${(result.confidence * 100).toFixed(0)}٪)` },
            }),
          ]);
          get().handleIntent(patientId, result.intent, trimmed);
        },

        // ── Intent router (the Communication Agent's brain) ──
        handleIntent: (patientId, intent, sourceText) => {
          const st = get();
          const offer = st.activeOffer;
          const hasOffer = offer?.patientId === patientId;
          const first = patientName(patientId).en.split(" ")[0];
          const lang = st.lang;
          const apt = myFutureAppointment(patientId);

          // In offer context, cancel/decline → decline; confirm → accept
          let eff = intent;
          if (hasOffer && (intent === "cancel" || intent === "decline")) eff = "decline";
          if (hasOffer && (intent === "confirm" || intent === "accept")) eff = "accept";

          switch (eff) {
            case "confirm": {
              if (apt) {
                set({
                  appointments: st.appointments.map((a) =>
                    a.id === apt.id ? { ...a, status: "confirmed" as const, confirmed: true } : a
                  ),
                });
                pushAudit([
                  mkAudit("protection", "reply_sent", {
                    inputs: { en: `${patientName(patientId).en} confirmed the appointment`, ar: `${patientName(patientId).ar} أكد الميعاد` },
                    decision: { en: "Mark confirmed, lower risk", ar: "تسجيل التأكيد وتقليل المخاطرة" },
                    reason: { en: "Confirmation removes +25 risk points", ar: "التأكيد بيشيل ٢٥ نقطة مخاطرة" },
                    result: { en: `Appointment confirmed for ${fmtTime(apt.start)}`, ar: `الميعاد اتأكد الساعة ${fmtTime(apt.start)}` },
                  }),
                ]);
                pushActivity("protection", { en: `${patientName(patientId).en} confirmed — risk lowered`, ar: `${patientName(patientId).ar} أكد — المخاطرة قلّت` });
                clinicReply(patientId, "confirmThanks", { name: first, treatment: apt.treatment.replace("_", " "), treatmentAr: TR_AR[apt.treatment] ?? apt.treatment, ...timeVars(apt.start) });
              } else {
                clinicReply(patientId, "alreadyConfirmed", { name: first, time: "6:00 PM", timeAr: "٦:٠٠ م" });
              }
              break;
            }
            case "cancel": {
              if (hasOffer) break;
              cancelAppointmentBy(patientId);
              break;
            }
            case "accept": {
              const ok = acceptOfferBy(patientId);
              if (!ok) {
                const rec = get().recovery;
                if (rec?.bookedBy?.patientId === patientId) {
                  clinicReply(patientId, "offerBooked", { name: first, treatment: rec.bookedBy.treatment.replace("_", " "), treatmentAr: TR_AR[rec.bookedBy.treatment as Treatment] ?? rec.bookedBy.treatment, ...timeVars(rec.start) });
                } else {
                  clinicReply(patientId, "noActiveOffer", { name: first });
                }
              }
              break;
            }
            case "decline": {
              if (hasOffer) {
                releaseHold("decline");
              } else {
                clinicReply(patientId, "noActiveOffer", { name: first });
              }
              break;
            }
            case "reschedule": {
              clinicReply(patientId, "rescheduleAck", { name: first });
              createTask(
                "callback",
                patientId,
                { en: `Call ${patientName(patientId).en} to reschedule`, ar: `الاتصال بـ ${patientName(patientId).ar} لإعادة الجدولة` },
                { en: `Patient asked to move their appointment: "${sourceText.slice(0, 120)}"`, ar: `المريض طلب تغيير ميعاده: "${sourceText.slice(0, 120)}"` },
                "communication"
              );
              break;
            }
            case "medical": {
              clinicReply(patientId, "medicalSafety", { name: first });
              createTask(
                "sensitive",
                patientId,
                { en: `Clinical follow-up: ${patientName(patientId).en}`, ar: `متابعة طبية: ${patientName(patientId).ar}` },
                {
                  en: `Patient message may describe symptoms: "${sourceText.slice(0, 140)}". No medical advice was given over chat. Staff should call the patient. Urgent symptoms need immediate care.`,
                  ar: `رسالة المريض فيها أعراض محتملة: "${sourceText.slice(0, 140)}". لم يتم تقديم نصائح طبية عبر المحادثة. يجب على الموظفين الاتصال بالمريض. الأعراض الطارئة تحتاج رعاية فورية.`,
                },
                "communication"
              );
              break;
            }
            case "complaint": {
              clinicReply(patientId, "complaintAck", { name: first });
              createTask(
                "callback",
                patientId,
                { en: `Handle complaint from ${patientName(patientId).en}`, ar: `معالجة شكوى من ${patientName(patientId).ar}` },
                { en: `Patient complaint: "${sourceText.slice(0, 140)}"`, ar: `شكوى المريض: "${sourceText.slice(0, 140)}"` },
                "communication"
              );
              break;
            }
            case "question": {
              pushAudit([
                mkAudit("communication", "reply_sent", {
                  inputs: { en: `${patientName(patientId).en} asked: "${sourceText.slice(0, 80)}"`, ar: `${patientName(patientId).ar} سأل: "${sourceText.slice(0, 80)}"` },
                  decision: { en: "Reply from fixed template", ar: "الرد من قالب ثابت" },
                  reason: { en: "Standard question — no medical content", ar: "سؤال معتاد — بدون محتوى طبي" },
                  result: { en: "Answered instantly, no staff time used", ar: "تم الرد فوراً بدون وقت للموظفين" },
                }),
              ]);
              if (apt) {
                clinicReply(patientId, "questionAppt", { name: first, ...timeVars(apt.start) });
              } else {
                clinicReply(patientId, "questionGeneric", { name: first });
              }
              break;
            }
            case "unclear": {
              const count = (get().unclearCounts[patientId] ?? 0) + 1;
              set({ unclearCounts: { ...get().unclearCounts, [patientId]: count } });
              if (count === 1) {
                clinicReply(patientId, "clarify", {});
                pushAudit([
                  mkAudit("communication", "reply_sent", {
                    inputs: { en: `Unclear message: "${sourceText.slice(0, 80)}"`, ar: `رسالة غير واضحة: "${sourceText.slice(0, 80)}"` },
                    decision: { en: "Ask one clarifying question", ar: "طرح سؤال توضيحي واحد" },
                    reason: { en: "Intent confidence below 60%", ar: "ثقة التصنيف أقل من ٦٠٪" },
                    result: { en: "Clarification requested", ar: "تم طلب توضيح" },
                  }),
                ]);
              } else {
                clinicReply(patientId, "unclearEscalate", { name: first });
                createTask(
                  "callback",
                  patientId,
                  { en: `Call ${patientName(patientId).en} — message not understood`, ar: `الاتصال بـ ${patientName(patientId).ar} — الرسالة غير مفهومة` },
                  { en: `Two unclear messages in a row: "${sourceText.slice(0, 140)}"`, ar: `رسالتان غير واضحتين متتاليتان: "${sourceText.slice(0, 140)}"` },
                  "communication"
                );
                set({ unclearCounts: { ...get().unclearCounts, [patientId]: 0 } });
              }
              break;
            }
          }
        },

        expireHold: (reason) => releaseHold(reason === "no_reply" ? "no_reply" : "timeout"),
        simulateNoReply: () => releaseHold("no_reply"),

        // Staff-triggered agent actions (Appointments page drawer)
        requestConfirmation: (patientId) => {
          const st = get();
          const apt = st.appointments.find(
            (a) => a.patientId === patientId && (a.status === "booked" || a.status === "confirmed") && new Date(a.start).getTime() > NOW()
          );
          const pn = patientName(patientId);
          if (!apt) return;
          if (apt.confirmed) {
            pushToast({ en: `${pn.en} already confirmed this appointment`, ar: `${pn.ar} أكد هذا الميعاد بالفعل` }, "clinic");
            return;
          }
          clinicReply(patientId, "confirmRequest", {
            name: pn.en.split(" ")[0],
            treatment: apt.treatment.replace("_", " "),
            treatmentAr: TR_AR[apt.treatment] ?? apt.treatment,
            ...timeVars(apt.start),
          }, [QR_CONFIRM, QR_CANCEL]);
          pushAudit([
            mkAudit("protection", "confirmation_sent", {
              inputs: { en: `${pn.en} · ${apt.treatment.replace("_", " ")} · ${fmtTime(apt.start)}`, ar: `${pn.ar} · ${fmtTime(apt.start)}` },
              decision: { en: "Send confirmation request", ar: "إرسال طلب تأكيد" },
              reason: { en: "Staff triggered the Protection Agent from the Appointments page", ar: "أطلق الموظف وكيل الحماية من صفحة المواعيد" },
              result: { en: "Request delivered in chat", ar: "تم إرسال الطلب في المحادثة" },
            }),
          ]);
          pushActivity("protection", { en: `Confirmation request sent to ${pn.en}`, ar: `تم إرسال طلب التأكيد إلى ${pn.ar}` });
        },
        staffCancel: (patientId) => cancelAppointmentBy(patientId, true),

        // Demo shortcuts: act as the currently-held candidate (their phone may not be on screen)
        simulateAccept: () => {
          const st = get();
          const rec = st.recovery;
          if (!rec || rec.status !== "held" || !rec.candidateEntryId) return;
          const entry = st.waitlist.find((w) => w.id === rec.candidateEntryId);
          if (!entry) return;
          get().handleIntent(entry.patientId, "accept", "(simulated acceptance)");
        },
        simulateDecline: () => {
          const st = get();
          const rec = st.recovery;
          if (!rec || rec.status !== "held" || !rec.candidateEntryId) return;
          const entry = st.waitlist.find((w) => w.id === rec.candidateEntryId);
          if (!entry) return;
          get().handleIntent(entry.patientId, "decline", "(simulated decline)");
        },

        approveTask: (id) => {
          set({ tasks: get().tasks.map((t) => (t.id === id ? { ...t, status: "approved" as const } : t)) });
          const t = get().tasks.find((x) => x.id === id);
          pushAudit([
            mkAudit("staff", "staff_task_resolved", {
              inputs: { en: t?.title ?? "task", ar: t?.titleAr ?? "مهمة" },
              decision: { en: "Staff approved the task", ar: "وافق الموظف على المهمة" },
              reason: { en: "Human-in-the-loop approval", ar: "موافقة بشرية على المهمة" },
              result: { en: "Task approved", ar: "تمت الموافقة على المهمة" },
            }),
          ]);
        },
        resolveTask: (id) => {
          set({ tasks: get().tasks.map((t) => (t.id === id ? { ...t, status: "resolved" as const } : t)) });
          pushAudit([
            mkAudit("staff", "staff_task_resolved", {
              inputs: { en: id, ar: id },
              decision: { en: "Staff resolved the task", ar: "أنهى الموظف المهمة" },
              reason: { en: "Human-in-the-loop", ar: "تدخل بشري" },
              result: { en: "Task closed", ar: "تم إغلاق المهمة" },
            }),
          ]);
        },

        // ── Scenario runner ──
        scenarioStart: () => {
          // Always start from a fresh seed so the scenario is reproducible
          set({
            ...freshSeed(),
            scenario: { running: true, paused: false, step: 0, mode: "scenario" },
            unread: {},
            toasts: [],
          });
          get().runScenarioStep(1);
        },
        scenarioPause: () => set({ scenario: { ...get().scenario, paused: true } }),
        scenarioResume: () => set({ scenario: { ...get().scenario, paused: false } }),
        scenarioNext: () => {
          const s = get().scenario;
          const next = Math.min(8, s.step + 1);
          set({ scenario: { ...s, step: next, running: next < 8 || s.step < 8, paused: false } });
          get().runScenarioStep(next);
        },
        scenarioStop: () => set({ scenario: { running: false, paused: false, step: 0, mode: "idle" } }),
        enterSandbox: () => set({ scenario: { running: false, paused: false, step: 0, mode: "sandbox" } }),

        runScenarioStep: (step) => {
          const st = get();

          set({ scenario: { running: true, paused: st.scenario.paused, step, mode: "scenario" } });

          const ahmedApt = st.appointments.find((a) => a.id === MAIN_SLOT_ID);
          const timeStr = ahmedApt ? fmtTime(ahmedApt.start) : "6:00 PM";

          switch (step) {
            case 1: {
              // Protection Agent scores the risk
              if (!ahmedApt) return;
              const risk = computeRisk(ahmedApt);
              set({ riskRevealed: true });
              pushAudit([
                mkAudit("protection", "risk_scored", {
                  inputs: { en: `${ahmedApt.patientName} · ${ahmedApt.treatment.replace("_", " ")} · ${timeStr}`, ar: `${ahmedApt.patientNameAr} · ${timeStr}` },
                  decision: { en: `No-show risk: ${risk.score}/100 (High)`, ar: `مخاطر الغياب: ${risk.score}/١٠٠ (عالية)` },
                  reason: {
                    en: risk.factors.filter((f) => f.active).map((f) => `${f.key} ${f.points > 0 ? "+" : ""}${f.points}`).join(" · "),
                    ar: risk.factors.filter((f) => f.active).map((f) => `${f.key} ${f.points > 0 ? "+" : ""}${f.points}`).join(" · "),
                  },
                  result: { en: "Flagged as high-risk — confirmation required", ar: "تم رصده كمخاطر عالية — مطلوب تأكيد" },
                }),
              ]);
              pushActivity("protection", {
                en: `Flagged Ahmed's ${timeStr} filling as High risk (${risk.score}/100)`,
                ar: `تم رصد معاد أحمد ${timeStr} كمخاطر عالية (${risk.score}/١٠٠)`,
              });
              pushToast({ en: `Protection Agent: Ahmed's appointment is High risk (${risk.score}/100)`, ar: `وكيل الحماية: معاد أحمد مخاطرة عالية (${risk.score}/١٠٠)` }, "clinic");
              break;
            }
            case 2: {
              if (!ahmedApt) return;
              const tv = timeVars(ahmedApt.start);
              clinicReply(AHMED_ID, "confirmRequest", {
                name: "Ahmed",
                treatment: "filling",
                ...tv,
              }, [QR_CONFIRM, QR_CANCEL]);
              pushAudit([
                mkAudit("protection", "confirmation_sent", {
                  inputs: { en: `${ahmedApt.patientName} · ${timeStr}`, ar: `${ahmedApt.patientNameAr} · ${timeStr}` },
                  decision: { en: "Send confirmation request", ar: "إرسال طلب تأكيد" },
                  reason: { en: "High-risk appointments always get a confirmation request 24h ahead", ar: "المواعيد عالية الخطورة بيوصلها طلب تأكيد قبل ٢٤ ساعة" },
                  result: { en: "Request delivered in chat", ar: "تم إرسال الطلب في المحادثة" },
                }),
              ]);
              pushActivity("protection", { en: "Confirmation request sent to Ahmed", ar: "تم إرسال طلب التأكيد لأحمد" });
              break;
            }
            case 3: {
              const t1 = NOW();
              const text = "I can't make it tomorrow, sorry.";
              const textAr = "مش هقدر أجي بكرة، آسف.";
              set(pushChat(AHMED_ID, { id: nextId("msg"), side: "patient", text, textAr, time: t1, intent: "cancel" }));
              set({ responseTimes: [...get().responseTimes, 4] });
              pushAudit([
                mkAudit("communication", "message_interpreted", {
                  inputs: { en: `Ahmed replied: "${text}"`, ar: `رد أحمد: "${textAr}"` },
                  decision: { en: "Intent: cancel (confidence 98%)", ar: "النية: إلغاء (ثقة ٩٨٪)" },
                  reason: { en: "Negation words checked before confirm words", ar: "تم فحص أدوات النفي قبل كلمات التأكيد" },
                  result: { en: "Handoff to cancellation flow", ar: "تم التحويل لمسار الإلغاء" },
                }),
              ]);
              pushActivity("communication", { en: "Ahmed's reply classified: cancel", ar: "رد أحمد اتصنف: إلغاء" });
              break;
            }
            case 4: {
              cancelAppointmentBy(AHMED_ID, false); // scenario reveals ranking/hold/offer as separate steps
              break;
            }
            case 5: {
              rankRecovery();
              const rec = get().recovery;
              const top = rec?.ranking?.ranked[0];
              const excl = rec?.ranking?.excluded ?? [];
              pushActivity("recovery", {
                en: `Filtered waitlist: ${rec?.ranking?.ranked.length ?? 0} eligible, ${excl.length} excluded (duration / clash / availability)${top ? ` — top: ${top.entry.name} (${top.score}/100)` : ""}`,
                ar: `تصفية قايمة الانتظار: ${rec?.ranking?.ranked.length ?? 0} صالحين، ${excl.length} مستبعدين${top ? ` — الأول: ${top.entry.name} (${top.score}/١٠٠)` : ""}`,
              });
              pushToast({ en: `Recovery Agent ranked the waitlist — top: ${top ? `${top.entry.name} (${top.score}/100)` : "none"}`, ar: `وكيل الاسترداد رتب قايمة الانتظار — الأول: ${top ? top.entry.nameAr : "—"}` }, "clinic");
              break;
            }
            case 6: {
              holdTopCandidate();
              break;
            }
            case 7: {
              sendOfferToCandidate();
              break;
            }
            case 8: {
              const ok = acceptOfferBy(MOHAMED_ID);
              if (ok) {
                set({ scenario: { running: false, paused: false, step: 8, mode: "scenario" } });
              }
              break;
            }
          }
        },
      };
    },
    {
      name: "novaclinic-demo-v1",
      storage: createJSONStorage(safeStorage),
      partialize: (s) => ({
        appointments: s.appointments,
        waitlist: s.waitlist,
        chats: s.chats,
        auditLog: s.auditLog,
        activities: s.activities,
        tasks: s.tasks,
        history: s.history,
        recovery: s.recovery,
        activeOffer: s.activeOffer,
        live: s.live,
        responseTimes: s.responseTimes,
        riskRevealed: s.riskRevealed,
        unclearCounts: s.unclearCounts,
        scenario: s.scenario,
        unread: s.unread,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    }
  )
);

function inferPhase(state: DemoStore, patientId: string): string {
  if (state.activeOffer?.patientId === patientId) return "offer";
  const apt = state.appointments.find(
    (a) => a.patientId === patientId && (a.status === "booked" || a.status === "confirmed")
  );
  return apt ? "confirmation" : "general";
}

// ─── KPI selector (pure) ─────────────────────────────────────────────────────

export function computeKpis(state: {
  history: HistoryDay[];
  live: { offersSent: number; offersAccepted: number; revenueRecovered: number; slotsRecovered: number };
  responseTimes: number[];
  tasks: StaffTask[];
}): Kpis {
  const sum = (fn: (d: HistoryDay) => number) => state.history.reduce((acc, d) => acc + fn(d), 0);
  const totalAppts = sum((d) => d.appointments);
  const totalNoShows = sum((d) => d.noShows);
  const totalCancels = sum((d) => d.cancellations);
  const totalRecovered = sum((d) => d.recovered);
  const totalRevenueLost = sum((d) => d.revenueLost);
  const totalRevenueRecovered = sum((d) => d.revenueRecovered);

  const avgResponseSec =
    state.responseTimes.length > 0
      ? state.responseTimes.reduce((a, b) => a + b, 0) / state.responseTimes.length
      : 480;

  const staffHoursSaved =
    (totalRecovered * 25 + state.tasks.length * 12 + state.history.length * 6 * 3) / 60;

  return {
    noShowRate: totalAppts > 0 ? (totalNoShows / totalAppts) * 100 : 0,
    slotsRecovered: totalRecovered + state.live.slotsRecovered,
    avgResponseMin: avgResponseSec / 60,
    revenueRecovered: totalRevenueRecovered + state.live.revenueRecovered,
    staffHoursSaved,
    recoverySuccessRate: totalCancels > 0 ? ((totalRecovered + state.live.offersAccepted) / (totalCancels + state.live.offersSent + 0.001)) * 100 : 0,
    offersSent: state.live.offersSent,
    offersAccepted: state.live.offersAccepted,
    revenueLostTotal: totalRevenueLost,
  } as Kpis;
}
