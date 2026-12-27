// ─── NovaClinic AI · shared domain types ───────────────────────────────────

export type Lang = "en" | "ar";

export type AgentId = "protection" | "recovery" | "communication";

export type RiskLevel = "low" | "medium" | "high";

export interface RiskFactor {
  key:
    | "base"
    | "notConfirmed"
    | "confirmed"
    | "noShows"
    | "lateCancellations"
    | "bookedLongAgo"
    | "firstVisit";
  points: number;
  active: boolean;
}

export interface RiskResult {
  score: number;
  level: RiskLevel;
  factors: RiskFactor[];
}

export type AppointmentStatus =
  | "booked"
  | "confirmed"
  | "cancelled"
  | "completed"
  | "no_show"
  | "open";

export type Treatment =
  | "filling"
  | "cleaning"
  | "checkup"
  | "root_canal"
  | "extraction"
  | "whitening";

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  patientNameAr: string;
  treatment: Treatment;
  start: string; // ISO datetime (local clinic time)
  durationMin: number;
  price: number; // EGP
  status: AppointmentStatus;
  confirmed: boolean;
  bookedDaysAgo: number;
  firstVisit: boolean;
  noShows: number;
  lateCancellations: number;
}

export type Urgency = "high" | "medium" | "low";

export interface WaitlistEntry {
  id: string;
  patientId: string;
  name: string;
  nameAr: string;
  phone: string;
  treatment: Treatment;
  treatmentDurationMin: number;
  price: number; // EGP — value recovered if this patient takes a slot
  urgency: Urgency;
  daysWaiting: number;
  noShows: number;
  fastResponder: boolean;
  availableAt: string; // earliest ISO datetime the patient can come
  declinedSlots: string[]; // slot ids this patient already declined
}

export interface WaitlistScoreItem {
  key: "urgency" | "daysWaiting" | "reliability" | "fastResponder";
  points: number;
  label: string;
  labelAr: string;
}

export interface WaitlistCandidate {
  entry: WaitlistEntry;
  score: number;
  breakdown: WaitlistScoreItem[];
}

export interface WaitlistExcluded {
  entry: WaitlistEntry;
  reason: "duration" | "availability" | "clash" | "declined";
}

export interface WaitlistResult {
  ranked: WaitlistCandidate[];
  excluded: WaitlistExcluded[];
}

export type SlotStatus = "booked" | "open" | "held";

export interface SlotHold {
  slotId: string;
  candidateId: string; // waitlist entry id
  expiresAt: number; // epoch ms
}

export type Intent =
  | "confirm"
  | "cancel"
  | "accept"
  | "decline"
  | "reschedule"
  | "medical"
  | "complaint"
  | "question"
  | "unclear";

export interface InterpretResult {
  intent: Intent;
  confidence: number;
  language: Lang;
}

export type ChatSide = "patient" | "clinic";

export interface QuickReply {
  label: string;
  labelAr: string;
  intent: Intent;
  text: string; // what gets "sent" if typed
}

export interface ChatMessage {
  id: string;
  side: ChatSide;
  text: string;
  textAr?: string;
  time: number;
  quickReplies?: QuickReply[];
  intent?: Intent;
  fromFallback?: boolean; // classifier fallback used (not shown to user)
}

export type AuditEvent =
  | "risk_scored"
  | "confirmation_sent"
  | "message_received"
  | "message_interpreted"
  | "reply_sent"
  | "appointment_cancelled"
  | "waitlist_ranked"
  | "hold_placed"
  | "hold_released"
  | "offer_sent"
  | "slot_booked"
  | "staff_task_created"
  | "staff_task_resolved"
  | "escalation";

export interface AuditEntry {
  id: string;
  time: number;
  agent: AgentId | "staff";
  event: AuditEvent;
  inputs: string;
  decision: string;
  reason: string;
  result: string;
  inputsAr: string;
  decisionAr: string;
  reasonAr: string;
  resultAr: string;
}

export type TaskStatus = "open" | "approved" | "resolved";

export interface StaffTask {
  id: string;
  createdAt: number;
  title: string;
  titleAr: string;
  detail: string;
  detailAr: string;
  patientName: string;
  patientNameAr: string;
  kind: "callback" | "sensitive" | "manual_booking" | "no_candidates";
  status: TaskStatus;
  handledByAgent: AgentId | "staff";
}

export interface ActivityEntry {
  id: string;
  time: number;
  agent: AgentId | "staff";
  text: string;
  textAr: string;
}

export interface Kpis {
  noShowRate: number; // %
  slotsRecovered: number;
  avgResponseMin: number;
  revenueRecovered: number; // EGP projected
  staffHoursSaved: number;
  recoverySuccessRate: number; // %
  revenueLostTotal: number; // EGP
  offersSent: number;
  offersAccepted: number;
}

export interface HistoryDay {
  date: string; // YYYY-MM-DD
  appointments: number;
  noShows: number;
  recovered: number;
  revenueLost: number;
  revenueRecovered: number;
  cancellations: number;
}

export interface ScenarioState {
  running: boolean;
  paused: boolean;
  step: number; // 0 = not started, 1..8 active
  mode: "idle" | "scenario" | "sandbox";
}
