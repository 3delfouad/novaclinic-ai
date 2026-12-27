"use client";

import React, { createContext, useContext, useEffect } from "react";
import { useDemo } from "./store";
import type { Lang } from "./engine/types";

// ─── Typed bilingual dictionary ───────────────────────────────────────────────
type Bi = readonly [string, string]; // [en, ar]

export const dict = {
  // Brand / header
  brand: ["NovaClinic AI", "نوفاكلينيك AI"],
  brandSub: ["Autonomous Clinic Operations Platform", "منصة تشغيل العيادات ذاتية الحكم"],
  mission: ["Prevent clinic revenue loss before it happens.", "امنع خسارة إيرادات العيادة قبل حدوثها."],
  clinicName: ["Nova Dental Clinic", "عيادة نوفا لطب الأسنان"],
  resetDemo: ["Reset demo", "إعادة تعيين العرض"],
  resetConfirm: ["Reset the whole demo to its initial state?", "إعادة تعيين العرض بالكامل لحالته الأولى؟"],
  langSwitch: ["العربية / English", "English / العربية"],
  tryTelegram: ["Try on Telegram", "جرّب على تليجرام"],
  telegramNote: ["A separate bot — does not update this dashboard", "بوت منفصل — لا يحدّث لوحة التحكم هذه"],
  simulatedData: ["Simulated data", "بيانات محاكاة"],

  // Nav
  navLive: ["Live Demo", "العرض المباشر"],
  navOverview: ["Overview", "نظرة عامة"],
  navAppointments: ["Appointments", "المواعيد"],
  navOperations: ["AI Operations", "عمليات الذكاء"],
  navRecovery: ["Slot Recovery", "استرداد المواعيد"],
  navPatients: ["Patients", "المرضى"],
  navReception: ["AI Reception", "الاستقبال الذكي"],
  navReports: ["Reports", "التقارير"],
  navGroupMain: ["Dashboard", "لوحة التحكم"],
  navGroupAgents: ["Agents", "الوكلاء"],

  // Agents
  agentProtection: ["Appointment Protection Agent", "وكيل حماية المواعيد"],
  agentProtectionDesc: ["Scores no-show risk for every appointment and sends confirmation requests.", "يحسب مخاطر الغياب لكل ميعاد ويرسل طلبات التأكيد."],
  agentRecovery: ["Smart Slot Recovery Agent", "وكيل الاسترداد الذكي للمواعيد"],
  agentRecoveryDesc: ["Finds freed slots, ranks the waitlist, holds the slot and confirms — never double-books.", "يجد المواعيد الفاضية، يرتب قايمة الانتظار، يحجز مؤقتاً ويؤكد — بدون حجز مزدوج أبداً."],
  agentCommunication: ["Patient Communication Agent", "وكيل تواصل المرضى"],
  agentCommunicationDesc: ["Understands replies, sends offers and alternatives, hands sensitive cases to staff.", "يفهم الردود، يرسل العروض والبدائل، ويحوّل الحالات الحساسة للموظفين."],
  statusActive: ["Active", "نشط"],
  statusIdle: ["Idle", "في الانتظار"],
  statusActing: ["Acting now", "يتحرك الآن"],
  statusWaiting: ["Waiting for patient", "بانتظار المريض"],

  // Live demo
  liveHeadline: ["Watch the clinic protect its own revenue — live.", "شاهد العيادة تحمي إيراداتها بنفسها — مباشرة."],
  liveSub: ["Three agents detect a risky appointment, recover the freed slot and answer patients. Every decision comes with its reasons.", "ثلاثة وكلاء يرصدون ميعاداً عالي المخاطر، يستردون المعاد الفاضي ويردّون على المرضى. كل قرار معه أسبابه."],
  runScenario: ["Run scenario", "شغّل السيناريو"],
  tryYourself: ["Try it yourself", "جرّب بنفسك"],
  pause: ["Pause", "إيقاف مؤقت"],
  resume: ["Resume", "متابعة"],
  nextStep: ["Next step", "الخطوة التالية"],
  scenarioDone: ["Scenario complete — every step is in the audit log.", "اكتمل السيناريو — كل خطوة مسجلة في سجل التدقيق."],
  scenarioRunning: ["Scenario playing", "السيناريو يعمل"],
  step: ["Step", "خطوة"],
  of: ["of", "من"],

  step1Caption: ["Protection Agent scores Ahmed's 6:00 PM filling as High risk (75/100) and shows each factor.", "وكيل الحماية يحسب معاد أحمد الساعة ٦:٠٠ كعالي المخاطر (٧٥/١٠٠) ويعرض كل عامل."],
  step2Caption: ["It sends Ahmed a confirmation request in chat.", "يرسل لأحمد طلب تأكيد في المحادثة."],
  step3Caption: ["Ahmed replies that he can't come — the Communication Agent classifies the intent.", "يرد أحمد بأنه لن يستطيع الحضور — وكيل التواصل يصنّف النية."],
  step4Caption: ["Appointment cancelled. The 6:00 PM slot turns visibly empty.", "تم إلغاء الميعاد. معاد الساعة ٦:٠٠ يظهر فارغاً بشكل واضح."],
  step5Caption: ["Recovery Agent filters and ranks the waitlist, showing each score breakdown. Top: Mohamed (90/100).", "وكيل الاسترداد يصفّي ويرتب قايمة الانتظار مع تفاصيل النقاط. الأول: محمد (٩٠/١٠٠)."],
  step6Caption: ["The slot is held for Mohamed with a visible 2-minute countdown.", "المعاد محجوز مؤقتاً لمحمد مع عداد دقيقتين واضح."],
  step7Caption: ["Communication Agent sends Mohamed the offer.", "وكيل التواصل يرسل العرض لمحمد."],
  step8Caption: ["Mohamed accepts. The slot is filled — 700 EGP revenue recovered (projected), logged end to end.", "محمد يقبل. المعاد اتفعل — استرداد ٧٠٠ جنيه (تقديري)، وكل شيء مسجل."],

  // Chat
  chatAhmed: ["Ahmed", "أحمد"],
  chatMohamed: ["Mohamed", "محمد"],
  ahmedRole: ["Patient · filling tomorrow 6:00 PM", "مريض · حشو بكرة ٦:٠٠ م"],
  mohamedRole: ["Patient · on waitlist", "مريض · على قايمة الانتظار"],
  typePlaceholder: ["Type a reply as {name}…", "اكتب رداً بدور {name}…"],
  send: ["Send", "إرسال"],
  demoDataNote: ["Demo data only. Do not enter real personal information.", "بيانات تجريبية فقط. لا تُدخل معلومات شخصية حقيقية."],
  poweredByGemini: ["Intent classification by Gemini — with a local fallback that always works.", "تصنيف النية بواسطة Gemini — مع بديل محلي يعمل دائماً."],
  typing: ["NovaClinic is typing", "نوفاكلين يكتب"],
  quickReplies: ["Quick replies", "ردود سريعة"],
  chipCancel: ["I can't come tomorrow", "مش هقدر أجي بكرة"],
  chipCancelText: ["I can't make it tomorrow, sorry.", "مش هقدر أجي بكرة، آسف."],
  chipSwollen: ["My face is swollen", "وشي منتفخ"],
  chipSwollenText: ["My face is swollen and it hurts a lot.", "وشي منتفخ وبيوجعني جداً."],
  chipTime: ["What time is my appointment?", "ميعادي الساعة كام؟"],
  chipTimeText: ["What time is my appointment tomorrow?", "ميعادي بكرة الساعة كام؟"],
  chipFranco: ["msh hay2dar agy", "msh hay2dar agy"],
  chipFrancoText: ["msh hay2dar agy bukra aslan", "msh hay2dar agy bukra aslan"],
  chipUnclear: ["hmm maybe later idk", "مش عارف يعني ممكن"],
  simulateNoReply: ["Simulate no reply", "محاكاة عدم الرد"],
  simReplyNote: ["Simulate the held patient's reply", "محاكاة رد المريض صاحب الحجز المؤقت"],
  simAccept: ["Accept", "يقبل"],
  simDecline: ["Decline", "يرفض"],
  actAs: ["Acting as {name} — replies you type are sent as this patient", "تتصرف بدور {name} — ما تكتبه يُرسل كأنه من هذا المريض"],

  // Clinic panel
  clinicBoard: ["Clinic board", "لوحة العيادة"],
  scheduleToday: ["Today", "اليوم"],
  scheduleTomorrow: ["Tomorrow", "الغد"],
  agentActivity: ["Agent activity", "نشاط الوكلاء"],
  waitlistPanel: ["Ranked waitlist", "قايمة الانتظار المرتبة"],
  holdExpiresIn: ["Hold expires in", "ينتهي الحجز المؤقت خلال"],
  heldFor: ["Held for {name}", "محجوز مؤقتاً لـ {name}"],
  slotFilled: ["Slot filled by {name}", "المعاد اتفعل بـ {name}"],
  revenueRecovered: ["Revenue recovered (projected)", "الإيراد المسترد (تقديري)"],
  slotOpen: ["Open slot", "معاد فاضي"],
  slotHeld: ["Held", "محجوز مؤقتاً"],
  slotBooked: ["Booked", "محجوز"],
  slotCancelled: ["Cancelled", "ملغي"],
  slotManual: ["Needs staff", "يحتاج موظف"],
  excluded: ["Excluded", "مستبعد"],
  excludedDuration: ["Treatment doesn't fit the slot", "العلاج لا يناسب مدة المعاد"],
  excludedAvailability: ["Not available at this time", "غير متاح في هذا الوقت"],
  excludedClash: ["Has a clashing appointment", "لديه ميعاد متعارض"],
  excludedDeclined: ["Already declined this slot", "رفض هذا المعاد من قبل"],
  scoreBreakdown: ["Score breakdown", "تفاصيل النقاط"],
  riskTitle: ["No-show risk", "مخاطر الغياب"],
  riskDisclaimer: ["Operational risk indicator, not a statistical probability.", "مؤشر مخاطر تشغيلي وليس احتمالاً إحصائياً."],
  riskHigh: ["High", "عالية"],
  riskMedium: ["Medium", "متوسطة"],
  riskLow: ["Low", "منخفضة"],
  factorBase: ["Baseline", "الأساس"],
  factorNotConfirmed: ["Not confirmed", "غير مؤكد"],
  factorConfirmed: ["Confirmed", "مؤكد"],
  factorNoShows: ["Previous no-shows", "غيابات سابقة"],
  factorLateCancellations: ["Late cancellations", "إلغاءات متأخرة"],
  factorBookedLongAgo: ["Booked more than 14 days ago", "محجوز من أكثر من ١٤ يوم"],
  factorFirstVisit: ["First visit", "زيارة أولى"],
  confirmations: ["Confirmations", "التأكيدات"],
  cancelAppt: ["Cancel appointment", "إلغاء الميعاد"],
  sendConfirmation: ["Send confirmation request", "إرسال طلب تأكيد"],

  // Tabs (mobile)
  tabClinic: ["Clinic", "العيادة"],
  tabAhmed: ["Ahmed", "أحمد"],
  tabMohamed: ["Mohamed", "محمد"],

  // KPIs
  kpiNoShowRate: ["No-show rate", "نسبة الغياب"],
  kpiSlotsRecovered: ["Slots recovered", "مواعيد مستردة"],
  kpiAvgResponse: ["Avg response time", "متوسط زمن الرد"],
  kpiRevenueRecovered: ["Revenue recovered (projected)", "الإيراد المسترد (تقديري)"],
  kpiStaffHoursSaved: ["Staff hours saved", "ساعات موظفين موفَّرة"],
  kpiRecoverySuccess: ["Recovery success rate", "نسبة نجاح الاسترداد"],
  kpiNoShowDesc: ["of appointments last 30 days", "من المواعيد في آخر ٣٠ يوم"],
  kpiSlotsDesc: ["freed slots filled again", "مواعيد فاضية اتفعلت من جديد"],
  kpiRespDesc: ["from message to answer", "من الرسالة إلى الرد"],
  kpiRevenueDesc: ["value of treatments rebooked", "قيمة العلاجات المعاد حجزها"],
  kpiHoursDesc: ["automated confirmations & replies", "تأكيدات وردود آلية"],
  kpiSuccessDesc: ["offers accepted / sent", "عروض قُبلت من المُرسلة"],
  highRiskAlerts: ["High-risk appointments", "مواعيد عالية المخاطر"],
  noAlerts: ["No high-risk appointments right now.", "لا توجد مواعيد عالية المخاطر حالياً."],
  viewAll: ["View all", "عرض الكل"],

  // Appointments
  apptsTitle: ["Appointments", "المواعيد"],
  apptsSub: ["Every appointment with its live risk badge and agent actions.", "كل ميعاد مع شارة المخاطر الحية وإجراءات الوكلاء."],
  apptDetails: ["Appointment details", "تفاصيل الميعاد"],
  close: ["Close", "إغلاق"],
  bookedAgo: ["Booked {n} days ago", "محجوز من {n} يوم"],
  noPastIssues: ["No past no-shows or late cancellations.", "لا غيابات أو إلغاءات متأخرة سابقاً."],
  riskFactors: ["Risk factors", "عوامل المخاطر"],
  awaitingConfirmation: ["Awaiting confirmation", "بانتظار التأكيد"],
  confirmedByPatient: ["Confirmed by patient", "مؤكد من المريض"],
  firstVisitPatient: ["First visit", "زيارة أولى"],
  returningPatient: ["Returning patient", "مريض عائد"],
  agentActions: ["Agent actions", "إجراءات الوكيل"],
  confirmationSentToast: ["Confirmation request sent to {name}", "تم إرسال طلب التأكيد إلى {name}"],
  alreadyConfirmedToast: ["{name} already confirmed this appointment", "{name} أكد هذا الميعاد بالفعل"],
  filterAll: ["All", "الكل"],
  filterToday: ["Today", "اليوم"],
  filterTomorrow: ["Tomorrow", "الغد"],
  filterHigh: ["High risk", "مخاطر عالية"],
  treatment: ["Treatment", "العلاج"],
  patient: ["Patient", "المريض"],
  time: ["Time", "الوقت"],
  status: ["Status", "الحالة"],
  risk: ["Risk", "المخاطر"],
  price: ["Price", "السعر"],
  statusBooked: ["Booked", "محجوز"],
  statusConfirmed: ["Confirmed", "مؤكد"],
  statusCancelled: ["Cancelled", "ملغي"],
  statusCompleted: ["Completed", "تم"],
  statusNoShow: ["No-show", "لم يحضر"],
  statusOpen: ["Open", "فاضي"],
  noAppointments: ["No appointments match this filter.", "لا مواعيد تطابق هذا الفلتر."],

  // Operations
  opsTitle: ["AI Operations Center", "مركز العمليات الذكية"],
  opsSub: ["The three agents, their live status, and every decision they made.", "الوكلاء الثلاثة وحالتهم الحية وكل قرار اتخذوه."],
  activityFeed: ["Activity feed", "سجل النشاط"],
  staffTasks: ["Staff task queue", "طابور مهام الموظفين"],
  noTasks: ["No open tasks — agents handled everything.", "لا مهام مفتوحة — الوكلاء أنجزوا كل شيء."],
  approve: ["Approve", "موافقة"],
  resolve: ["Resolve", "إنهاء"],
  approved: ["Approved", "تمت الموافقة"],
  resolved: ["Resolved", "منتهي"],
  open: ["Open", "مفتوحة"],
  auditLog: ["Audit log", "سجل التدقيق"],
  auditSearch: ["Search agent, event, decision…", "ابحث في الوكيل أو الحدث أو القرار…"],
  colTime: ["Time", "الوقت"],
  colAgent: ["Agent", "الوكيل"],
  colEvent: ["Event", "الحدث"],
  colInputs: ["Inputs", "المدخلات"],
  colDecision: ["Decision", "القرار"],
  colReason: ["Reason", "السبب"],
  colResult: ["Result", "النتيجة"],
  noAudit: ["No matching audit entries.", "لا نتائج مطابقة في السجل."],

  // Recovery page
  recoveryTitle: ["Slot Recovery", "استرداد المواعيد"],
  recoverySub: ["Open slots, ranked candidates with full score breakdowns, hold countdown and outcome.", "المواعيد الفاضية والمرشحون المرتبون مع تفاصيل النقاط وعداد الحجز والنتيجة."],
  noOpenSlots: ["No open slots right now. Run the scenario or cancel an appointment to free one.", "لا مواعيد فاضية حالياً. شغّل السيناريو أو ألغِ ميعاداً لتفريغ واحد."],
  candidates: ["Ranked candidates", "المرشحون المرتبون"],
  outcome: ["Outcome", "النتيجة"],
  urgency: ["Urgency", "الاستعجال"],
  daysWaiting: ["Days waiting", "أيام الانتظار"],
  reliability: ["Reliability", "الالتزام"],
  fastResponder: ["Fast responder", "يرد بسرعة"],

  // Patients
  patientsTitle: ["Patients", "المرضى"],
  patientsSub: ["Demo patient records — names and numbers are fictional.", "سجلات مرضى تجريبية — الأسماء والأرقام وهمية."],
  waitlist: ["Waitlist", "قايمة الانتظار"],
  onWaitlist: ["On waitlist", "على قايمة الانتظار"],
  appointmentsHistory: ["Appointments", "المواعيد"],
  riskFactorsHistory: ["History", "السجل"],
  phone: ["Phone", "الهاتف"],
  searchPatients: ["Search patients…", "ابحث عن مريض…"],
  pastNoShows: ["No-shows", "غيابات"],
  lateCancels: ["Late cancellations", "إلغاءات متأخرة"],
  upcomingCount: ["{n} upcoming", "{n} قادم"],
  noPatientsMatch: ["No patients match your search.", "لا مرضى يطابقون البحث."],
  waitlistSince: ["Waiting {n} days", "منتظر {n} يوم"],

  // Reception
  receptionTitle: ["AI Reception", "الاستقبال الذكي"],
  receptionSub: ["Every conversation the Communication Agent handled. Read-only transcripts.", "كل محادثة تولّاها وكيل التواصل. نصوص للقراءة فقط."],
  noConversations: ["No conversations yet. Run the scenario or send a message in the Live Demo.", "لا محادثات بعد. شغّل السيناريو أو أرسل رسالة في العرض المباشر."],
  messages: ["Messages", "الرسائل"],

  // Reports
  reportsTitle: ["Reports", "التقارير"],
  reportsSub: ["Simulated 30-day performance of the three agents.", "أداء الوكلاء الثلاثة خلال ٣٠ يوماً محاكاةً."],
  exportCsv: ["Export CSV", "تصدير CSV"],
  revenueLostVsRecovered: ["Revenue lost vs recovered", "الإيراد المفقود مقابل المسترد"],
  noShowsPerDay: ["No-shows per day", "الغيابات اليومية"],
  recoveredPerDay: ["Recovered slots per day", "المواعيد المستردة يومياً"],
  roadmap: ["Roadmap (future work)", "خطة الطريق (أعمال مستقبلية)"],
  roadmapMl: ["ML no-show prediction", "توقع الغياب بالتعلم الآلي"],
  roadmapMlDesc: ["Logistic Regression and Random Forest models, evaluated with precision, recall and F1 — trained on real history once integrated.", "نماذج الانحدار اللوجستي والغابات العشوائية، مقيمة بالدقة والاستدعاء وF1 — تُدرّب على سجل حقيقي بعد التكامل."],
  roadmapWhatsapp: ["WhatsApp integration", "تكامل واتساب"],
  roadmapWhatsappDesc: ["Same agents over the WhatsApp Business API, with template messages approved by Meta.", "نفس الوكلاء عبر واتساب للأعمال مع رسائل معتمدة من ميتا."],
  roadmapIntegrations: ["Clinic system integrations", "تكامل أنظمة العيادات"],
  roadmapIntegrationsDesc: ["Two-way sync with clinic management systems so agents act on the real calendar.", "مزامنة ثنائية الاتجاه مع أنظمة إدارة العيادات ليعمل الوكلاء على التقويم الحقيقي."],
  futureWorkBadge: ["Future work", "عمل مستقبلي"],

  // Charts / misc
  revenue: ["Revenue (EGP)", "الإيراد (جنيه)"],
  slots: ["Slots", "مواعيد"],
  last30: ["Last 30 days", "آخر ٣٠ يوماً"],
  today: ["Today", "اليوم"],
  tomorrow: ["Tomorrow", "الغد"],
  loading: ["Preparing your demo clinic…", "جارٍ تحضير عيادة العرض…"],
  whyThisMatters: ["Why this matters", "لماذا هذا مهم"],
  noDoubleBooking: ["A held or booked slot can never be offered twice.", "المعاد المحجوز أو المضبوط لا يمكن عرضه مرتين أبداً."],
  humanLoop: ["Human-in-the-loop", "التدخل البشري"],
  escDesc: ["Sensitive cases always go to a person, with an audit trail.", "الحالات الحساسة تذهب دائماً لشخص حقيقي، مع سجل كامل."],
  liveMetricOffers: ["Offers sent", "عروض مُرسلة"],
  liveMetricAccepted: ["Accepted", "قُبلت"],
  liveMetricRecovered: ["Recovered live", "مستردة مباشرة"],
  holdSimNote: ["Demo shortcut — jump to the moment the hold expires", "اختصار للعرض — انتقل مباشرة إلى لحظة انتهاء الحجز المؤقت"],
  waitlistEmpty: ["Waitlist is empty — everyone got booked.", "قايمة الانتظار فاضية — كل المرضى اتحجزوا."],
  notRankedYet: ["Not ranked yet — the Recovery Agent ranks this list when a slot frees.", "لم تُرتب بعد — وكيل الاسترداد يرتب القايمة عند تفرغ معاد."],
} as const;

export type DictKey = keyof typeof dict;

export function tr(lang: Lang, key: DictKey): string {
  const entry = dict[key] as unknown as Bi;
  return lang === "ar" ? entry[1] : entry[0];
}

export function trf(lang: Lang, key: DictKey, vars: Record<string, string | number>): string {
  let s = tr(lang, key);
  for (const [k, v] of Object.entries(vars)) {
    s = s.replace(`{${k}}`, String(v));
  }
  return s;
}

// ─── Date / number formatting helpers ────────────────────────────────────────

export function fmtDate(lang: Lang, iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return d.toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export function fmtTime(lang: Lang, iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return d.toLocaleTimeString(lang === "ar" ? "ar-EG" : "en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function fmtDateTime(lang: Lang, epoch: number): string {
  const d = new Date(epoch);
  return `${d.toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB", { day: "numeric", month: "short" })} · ${d.toLocaleTimeString(lang === "ar" ? "ar-EG" : "en-US", { hour: "numeric", minute: "2-digit" })}`;
}

export function fmtNum(lang: Lang, n: number, opts?: Intl.NumberFormatOptions): string {
  return n.toLocaleString(lang === "ar" ? "ar-EG" : "en-US", opts);
}

export function fmtEgp(lang: Lang, n: number): string {
  return lang === "ar" ? `${fmtNum(lang, Math.round(n))} جنيه` : `${fmtNum(lang, Math.round(n))} EGP`;
}

// ─── Context ────────────────────────────────────────────────────────────────

const LangCtx = createContext<{ lang: Lang; t: (k: DictKey) => string; tf: (k: DictKey, v: Record<string, string | number>) => string; dir: "ltr" | "rtl" }>({
  lang: "en",
  t: (k) => dict[k][0],
  tf: (k, v) => {
    let s: string = dict[k][0];
    for (const [key, val] of Object.entries(v)) s = s.replace(`{${key}}`, String(val));
    return s;
  },
  dir: "ltr",
});

export function LangProvider({ children }: { children: React.ReactNode }) {
  const lang = useDemo((s) => s.lang);
  const setLang = useDemo((s) => s.setLang);

  // On first mount: restore saved language choice (does NOT reset demo state)
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("novaclinic-lang");
      if (saved === "ar" || saved === "en") {
        if (saved !== useDemo.getState().lang) setLang(saved);
      }
    } catch { /* ignore */ }
  }, [setLang]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  const value = {
    lang,
    t: (k: DictKey) => tr(lang, k),
    tf: (k: DictKey, v: Record<string, string | number>) => trf(lang, k, v),
    dir: (lang === "ar" ? "rtl" : "ltr") as "ltr" | "rtl",
  };
  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>;
}

export function useT() {
  return useContext(LangCtx);
}
