import type {
  ActivityEntry,
  Appointment,
  AuditEntry,
  ChatMessage,
  HistoryDay,
  StaffTask,
  WaitlistEntry,
} from "./types";

// ─── Deterministic seed for the demo clinic ──────────────────────────────────
// Dates are computed from "today" at seed time, so the scenario is always "tomorrow".
// Uses a seeded PRNG so every judge gets the same coherent clinic.

function mulberry32(a: number) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rnd = mulberry32(20261229);

export function atHour(daysFromToday: number, hour: number, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  d.setHours(hour, minute, 0, 0);
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60_000).toISOString();
}

export function dateKey(daysFromToday: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60_000).toISOString().slice(0, 10);
}

const SYNTHETIC_NAMES: [string, string][] = [
  ["Mona Adel", "منى عادل"],
  ["Karim Fouad", "كريم فؤاد"],
  ["Nour Hassan", "نور حسن"],
  ["Yara Samir", "يارا سمير"],
  ["Tarek Mostafa", "طارق مصطفى"],
  ["Hana Gamal", "هانة جمال"],
  ["Ali Reda", "علي رضا"],
  ["Salma Nabil", "سلمى نبيل"],
  ["Amr Zaki", "عمرو زكي"],
  ["Farida Kamel", "فريدة كامل"],
  ["Hossam Fahmy", "حسام فهمي"],
  ["Laila Sherif", "ليلى شريف"],
  ["Mahmoud Ezz", "محمود عز"],
  ["Rana Wael", "رنا وائل"],
  ["Sherif Lotfy", "شريف لطفي"],
  ["Dalia Hosny", "داليا حسني"],
  ["Khaled Sabry", "خالد صبري"],
  ["Menna Ashour", "منة عاشور"],
  ["Wael Emad", "وائل عماد"],
  ["Aya Fathy", "آية فتحي"],
  ["Mostafa Hegazy", "مصطفى حجازي"],
  ["Heba Saeed", "هبة سعيد"],
  ["Amir Nasser", "أمير ناصر"],
  ["Celine Magdy", "سيلين مجدي"],
  ["Bassam Roshdy", "بسام رشدي"],
];

const TREATMENTS = [
  { t: "cleaning" as const, dur: 30, price: 500 },
  { t: "filling" as const, dur: 45, price: 800 },
  { t: "checkup" as const, dur: 30, price: 350 },
  { t: "extraction" as const, dur: 45, price: 950 },
  { t: "whitening" as const, dur: 45, price: 1500 },
];

let idc = 0;
export function nextId(prefix: string): string {
  idc += 1;
  return `${prefix}-${idc.toString().padStart(3, "0")}`;
}

export interface SeedData {
  appointments: Appointment[];
  waitlist: WaitlistEntry[];
  chats: Record<string, ChatMessage[]>;
  auditLog: AuditEntry[];
  activities: ActivityEntry[];
  tasks: StaffTask[];
  history: HistoryDay[];
}

export const MAIN_SLOT_ID = "apt-ahmed-filling";
export const AHMED_ID = "p-ahmed";
export const MOHAMED_ID = "p-mohamed";
export const SARA_ID = "p-sara";
export const OMAR_ID = "p-omar";
export const YOUSSEF_ID = "p-youssef";
export const DINA_ID = "p-dina";
export const KHALED2_ID = "p-khaled2";

function mkAppt(
  patientId: string,
  name: string,
  nameAr: string,
  treatment: Appointment["treatment"],
  start: string,
  durationMin: number,
  price: number,
  status: Appointment["status"],
  confirmed: boolean,
  bookedDaysAgo: number,
  firstVisit: boolean,
  noShows: number,
  lateCancellations: number,
  id?: string
): Appointment {
  return {
    id: id ?? nextId("apt"),
    patientId,
    patientName: name,
    patientNameAr: nameAr,
    treatment,
    start,
    durationMin,
    price,
    status,
    confirmed,
    bookedDaysAgo,
    firstVisit,
    noShows,
    lateCancellations,
  };
}

export function buildSeed(): SeedData {
  idc = 0;

  // ── Named scenario patients & appointments ──
  const appointments: Appointment[] = [];

  // Today's schedule (a normal busy day)
  appointments.push(
    mkAppt("p-mona", "Mona Adel", "منى عادل", "cleaning", atHour(0, 9), 30, 500, "completed", true, 6, false, 0, 0),
    mkAppt("p-karim", "Karim Fouad", "كريم فؤاد", "checkup", atHour(0, 10), 30, 350, "completed", true, 3, false, 0, 0),
    mkAppt("p-nour", "Nour Hassan", "نور حسن", "filling", atHour(0, 11), 45, 800, "completed", true, 9, false, 1, 0),
    mkAppt("p-yara", "Yara Samir", "يارا سمير", "whitening", atHour(0, 13), 45, 1500, "confirmed", true, 4, false, 0, 0),
    mkAppt("p-tarek", "Tarek Mostafa", "طارق مصطفى", "extraction", atHour(0, 15), 45, 950, "booked", false, 2, false, 1, 1)
  );

  // Tomorrow's schedule — the main stage
  appointments.push(
    mkAppt(AHMED_ID, "Ahmed Hassan", "أحمد حسن", "filling", atHour(1, 18), 45, 900, "booked", false, 5, false, 2, 1, MAIN_SLOT_ID),
    mkAppt("p-hana", "Hana Gamal", "هانة جمال", "cleaning", atHour(1, 10), 30, 500, "confirmed", true, 7, false, 0, 0),
    mkAppt("p-ali", "Ali Reda", "علي رضا", "checkup", atHour(1, 11), 30, 350, "confirmed", true, 12, false, 0, 0),
    mkAppt("p-salma", "Salma Nabil", "سلمى نبيل", "filling", atHour(1, 13), 45, 800, "booked", false, 3, false, 0, 0),
    mkAppt("p-amr", "Amr Zaki", "عمرو زكي", "extraction", atHour(1, 16), 45, 950, "confirmed", true, 8, true, 0, 0),
    mkAppt("p-farida", "Farida Kamel", "فريدة كامل", "whitening", atHour(1, 19), 45, 1500, "confirmed", true, 6, false, 0, 0)
  );

  // Rest of the two-week board (past completed + upcoming)
  for (let d = 7; d >= 2; d--) {
    const n = 2 + Math.floor(rnd() * 2);
    for (let i = 0; i < n; i++) {
      const [name, nameAr] = SYNTHETIC_NAMES[Math.floor(rnd() * SYNTHETIC_NAMES.length)];
      const tr = TREATMENTS[Math.floor(rnd() * TREATMENTS.length)];
      appointments.push(
        mkAppt(`p-s${d}-${i}`, name, nameAr, tr.t, atHour(-d, 10 + Math.floor(rnd() * 8)), tr.dur, tr.price, "completed", true, 5 + d, false, 0, 0)
      );
    }
  }
  for (let d = 2; d <= 7; d++) {
    const n = 2 + Math.floor(rnd() * 2);
    for (let i = 0; i < n; i++) {
      const [name, nameAr] = SYNTHETIC_NAMES[Math.floor(rnd() * SYNTHETIC_NAMES.length)];
      const tr = TREATMENTS[Math.floor(rnd() * TREATMENTS.length)];
      appointments.push(
        mkAppt(`p-f${d}-${i}`, name, nameAr, tr.t, atHour(d, 10 + Math.floor(rnd() * 8)), tr.dur, tr.price, rnd() > 0.3 ? "confirmed" : "booked", rnd() > 0.3, 2 + Math.floor(rnd() * 10), rnd() > 0.85, 0, 0)
      );
    }
  }

  // ── Waitlist ──
  const waitlist: WaitlistEntry[] = [
    {
      id: "wl-mohamed", patientId: MOHAMED_ID, name: "Mohamed Sherif", nameAr: "محمد شريف",
      phone: "+20 100 111 2233", treatment: "filling", treatmentDurationMin: 30, price: 700,
      urgency: "high", daysWaiting: 18, noShows: 0, fastResponder: true,
      availableAt: atHour(0, 8), declinedSlots: [],
    },
    {
      id: "wl-sara", patientId: SARA_ID, name: "Sara Ehab", nameAr: "سارة إيهاب",
      phone: "+20 100 222 3344", treatment: "cleaning", treatmentDurationMin: 30, price: 500,
      urgency: "medium", daysWaiting: 24, noShows: 0, fastResponder: false,
      availableAt: atHour(0, 8), declinedSlots: [],
    },
    {
      id: "wl-omar", patientId: OMAR_ID, name: "Omar Laila", nameAr: "عمر ليلى",
      phone: "+20 100 333 4455", treatment: "checkup", treatmentDurationMin: 45, price: 350,
      urgency: "low", daysWaiting: 30, noShows: 1, fastResponder: true,
      availableAt: atHour(0, 8), declinedSlots: [],
    },
    {
      id: "wl-youssef", patientId: YOUSSEF_ID, name: "Youssef Nadim", nameAr: "يوسف نديم",
      phone: "+20 100 444 5566", treatment: "root_canal", treatmentDurationMin: 90, price: 2200,
      urgency: "high", daysWaiting: 9, noShows: 0, fastResponder: false,
      availableAt: atHour(0, 8), declinedSlots: [],
    },
    {
      id: "wl-dina", patientId: DINA_ID, name: "Dina Rashad", nameAr: "دينا رشاد",
      phone: "+20 100 555 6677", treatment: "extraction", treatmentDurationMin: 45, price: 950,
      urgency: "medium", daysWaiting: 11, noShows: 0, fastResponder: true,
      availableAt: atHour(0, 8), declinedSlots: [],
    },
    {
      id: "wl-khaled2", patientId: KHALED2_ID, name: "Khaled Mansour", nameAr: "خالد منصور",
      phone: "+20 100 666 7788", treatment: "whitening", treatmentDurationMin: 45, price: 1500,
      urgency: "low", daysWaiting: 4, noShows: 0, fastResponder: false,
      availableAt: atHour(2, 8), declinedSlots: [],
    },
  ];
  // Dina has a clashing appointment overlapping the freed slot (18:00 tomorrow, 17:30–18:30)
  appointments.push(
    mkAppt(DINA_ID, "Dina Rashad", "دينا رشاد", "checkup", atHour(1, 17, 30), 60, 350, "confirmed", true, 4, false, 0, 0)
  );

  // ── Chats start empty; scenario writes into them ──
  const chats: Record<string, ChatMessage[]> = {};

  // ── Seeded audit entries (this morning's routine work) ──
  const t0 = Date.now() - 3 * 3600_000;
  const auditLog: AuditEntry[] = [
    {
      id: nextId("aud"), time: t0, agent: "protection", event: "risk_scored",
      inputs: "Tomorrow's schedule (6 appointments)",
      decision: "Scored 6 appointments for no-show risk",
      reason: "Daily pre-visit protection scan",
      result: "1 high-risk found (Ahmed Hassan · filling 18:00)",
      inputsAr: "جدول الغد (٦ مواعيد)", decisionAr: "حساب مخاطر الغياب لـ ٦ مواعيد",
      reasonAr: "الفحص الوقائي اليومي قبل المواعيد", resultAr: "تم العثور على موعد عالي الخطورة (أحمد حسن · حشو ٦:٠٠ م)",
    },
    {
      id: nextId("aud"), time: t0 + 900_000, agent: "communication", event: "reply_sent",
      inputs: "Yara Samir asked about whitening price",
      decision: "Replied with fixed price template",
      reason: "Standard pricing question — no staff time needed",
      result: "Answered in 24 seconds",
      inputsAr: "سألت يارا سمير عن سعر التبييض", decisionAr: "تم الرد بقالب السعر الثابت",
      reasonAr: "سؤال سعر معتاد — لا يحتاج وقت الموظفين", resultAr: "تم الرد في ٢٤ ثانية",
    },
    {
      id: nextId("aud"), time: t0 + 1800_000, agent: "protection", event: "confirmation_sent",
      inputs: "Farida Kamel · whitening · tomorrow 19:00",
      decision: "Sent confirmation request",
      reason: "Auto-confirm all appointments 24h ahead",
      result: "Patient confirmed within 12 minutes",
      inputsAr: "فريدة كامل · تبييض · الغد ٧:٠٠ م", decisionAr: "إرسال طلب تأكيد",
      reasonAr: "تأكيد تلقائي للمواعيد قبل ٢٤ ساعة", resultAr: "أكدت المريضة خلال ١٢ دقيقة",
    },
  ];

  const activities: ActivityEntry[] = [
    {
      id: nextId("act"), time: t0, agent: "protection",
      text: "Scanned tomorrow's schedule — 1 high-risk appointment flagged",
      textAr: "فحص جدول الغد — تم رصد موعد واحد عالي الخطورة",
    },
    {
      id: nextId("act"), time: t0 + 900_000, agent: "communication",
      text: "Answered pricing question from Yara Samir (24s)",
      textAr: "أجاب على سؤال السعر من يارا سمير (٢٤ ثانية)",
    },
    {
      id: nextId("act"), time: t0 + 1800_000, agent: "protection",
      text: "Farida Kamel confirmed her appointment",
      textAr: "فريدة كامل أكدت موعدها",
    },
  ];

  const tasks: StaffTask[] = [
    {
      id: nextId("task"), createdAt: t0 + 600_000,
      title: "Confirm insurance coverage for crown",
      titleAr: "تأكيد تغطية التأمين للتركيبة",
      detail: "Patient asked whether their insurance covers the crown scheduled next week. Needs a staff member to check the policy.",
      detailAr: "سأل المريض عما إذا كان التأمين يغطي التركيبة المجدلة الأسبوع القادم. يحتاج موظف للتحقق من البوليصة.",
      patientName: "Nour Hassan", patientNameAr: "نور حسن",
      kind: "callback", status: "open", handledByAgent: "communication",
    },
  ];

  // ── 30 days of history, consistent with the KPIs ──
  const history: HistoryDay[] = [];
  for (let d = 29; d >= 0; d--) {
    const dayAppts = 11 + Math.floor(rnd() * 4);
    const noShows = rnd() < 0.7 ? 2 : 3;
    const cancellations = rnd() < 0.5 ? 1 : 2;
    const recovered = Math.round(cancellations * (rnd() < 0.75 ? 1 : 0.5));
    const avgPrice = 850;
    history.push({
      date: dateKey(-d),
      appointments: dayAppts,
      noShows,
      cancellations,
      recovered,
      revenueLost: Math.round(noShows * avgPrice * (0.9 + rnd() * 0.3)),
      revenueRecovered: Math.round(recovered * avgPrice * (0.9 + rnd() * 0.3)),
    });
  }
  return { appointments, waitlist, chats, auditLog, activities, tasks, history };
}
