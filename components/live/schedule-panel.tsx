"use client";

import { AlertTriangle, CalendarCheck, Clock, Lock, Sparkles, Stethoscope } from "lucide-react";
import { useDemo, computeRisk } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/primitives";
import type { Appointment, WaitlistEntry } from "@/lib/engine/types";

function dayStart(offset: number): number {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function SchedulePanel() {
  const { lang, t, tf } = useT();
  const appointments = useDemo((s) => s.appointments);
  const waitlist = useDemo((s) => s.waitlist);
  const recovery = useDemo((s) => s.recovery);
  const riskRevealed = useDemo((s) => s.riskRevealed);

  const today0 = dayStart(0);
  const tomorrow0 = dayStart(1);

  const forDay = (from: number) =>
    appointments
      .filter((a) => {
        const s = new Date(a.start).getTime();
        return s >= from && s < from + 86_400_000;
      })
      .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

  const today = forDay(today0);
  const tomorrow = forDay(tomorrow0);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <DayList label={t("scheduleToday")} appts={today} recovery={recovery} riskRevealed={riskRevealed} lang={lang} t={t} tf={tf} waitlist={waitlist} />
      <DayList label={t("scheduleTomorrow")} appts={tomorrow} recovery={recovery} riskRevealed={riskRevealed} lang={lang} t={t} tf={tf} waitlist={waitlist} highlight />
    </div>
  );
}

function DayList({
  label,
  appts,
  recovery,
  riskRevealed,
  lang,
  t,
  tf,
  waitlist,
  highlight,
}: {
  label: string;
  appts: Appointment[];
  recovery: ReturnType<typeof useDemo.getState>["recovery"];
  riskRevealed: boolean;
  lang: "en" | "ar";
  t: ReturnType<typeof useT>["t"];
  tf: ReturnType<typeof useT>["tf"];
  waitlist: WaitlistEntry[];
  highlight?: boolean;
}) {
  const recoveryAppt = appts.find((a) => recovery && a.id === recovery.slotId);
  const items: React.ReactNode[] = [];

  for (const a of appts) {
    const isRecoveredSlot = recovery && a.id === recovery.slotId;
    const risk = computeRisk(a);
    if (isRecoveredSlot) {
      items.push(
        <RecoveredSlotCard key={a.id} recovery={recovery!} appt={a} t={t} tf={tf} lang={lang} waitlist={waitlist} />
      );
      continue; // replace the cancelled row with the live slot card
    }
    if (a.status === "cancelled") continue; // other cancelled rows hidden from schedule
    items.push(
      <div
        key={a.id}
        className={cn(
          "flex items-center gap-2.5 rounded-xl border px-3 py-2",
          a.status === "completed" ? "border-line bg-white opacity-70" : "border-line bg-white"
        )}
      >
        <span className="w-14 shrink-0 text-xs font-semibold tabular-nums text-ink-soft">
          {new Date(a.start).toLocaleTimeString(lang === "ar" ? "ar-EG" : "en-US", { hour: "numeric", minute: "2-digit" })}
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-medium text-ink">
            {lang === "ar" ? a.patientNameAr : a.patientName}
          </div>
          <div className="truncate text-[11px] text-ink-faint">
            {treatmentLabel(a.treatment, lang)} · {a.durationMin} min · {a.price.toLocaleString(lang === "ar" ? "ar-EG" : "en-US")} EGP
          </div>
        </div>
        {a.status === "completed" ? (
          <Badge tone="low">{t("statusCompleted")}</Badge>
        ) : a.status === "no_show" ? (
          <Badge tone="high">{t("statusNoShow")}</Badge>
        ) : (
          <>
            {riskRevealed && (a.status === "booked" || a.status === "confirmed") ? (
              <Badge tone={risk.level === "high" ? "high" : risk.level === "medium" ? "medium" : "low"}>
                {t("riskTitle")} {risk.score}
              </Badge>
            ) : null}
            {a.status === "confirmed" ? <Badge tone="ok">{t("statusConfirmed")}</Badge> : null}
          </>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className={cn("mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide", highlight ? "text-primary" : "text-ink-faint")}>
        {highlight ? <CalendarCheck className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
        {label}
      </div>
      <div className="space-y-1.5">{items}</div>
    </div>
  );
}

function RecoveredSlotCard({
  recovery,
  appt,
  t,
  tf,
  lang,
  waitlist,
}: {
  recovery: NonNullable<ReturnType<typeof useDemo.getState>["recovery"]>;
  appt: Appointment;
  t: ReturnType<typeof useT>["t"];
  tf: ReturnType<typeof useT>["tf"];
  lang: "en" | "ar";
  waitlist: WaitlistEntry[];
}) {
  const bookedBy = recovery.bookedBy;
  const heldEntry = waitlist.find((w) => w.id === recovery.candidateEntryId);
  const heldName = bookedBy
    ? (lang === "ar" ? bookedBy.nameAr : bookedBy.name)
    : heldEntry
      ? (lang === "ar" ? heldEntry.nameAr : heldEntry.name)
      : "";

  const state =
    recovery.status === "booked"
      ? { tone: "ok" as const, icon: <Stethoscope className="h-3.5 w-3.5" /> }
      : recovery.status === "held"
        ? { tone: "accent" as const, icon: <Lock className="h-3.5 w-3.5" /> }
        : recovery.status === "manual"
          ? { tone: "medium" as const, icon: <AlertTriangle className="h-3.5 w-3.5" /> }
          : { tone: "open" as const, icon: <Sparkles className="h-3.5 w-3.5" /> };

  return (
    <div
      className={cn(
        "slot-pulse flex items-center gap-2.5 rounded-xl border-2 px-3 py-2.5",
        recovery.status === "booked" && "border-status-ok bg-status-ok-soft",
        recovery.status === "held" && "border-accent bg-accent-soft",
        recovery.status === "open" && "border-slot-open-border bg-slot-open",
        recovery.status === "manual" && "border-status-warn bg-status-warn-soft"
      )}
    >
      <span className="w-14 shrink-0 text-xs font-bold tabular-nums text-primary-deep">
        {new Date(appt.start).toLocaleTimeString(lang === "ar" ? "ar-EG" : "en-US", { hour: "numeric", minute: "2-digit" })}
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13px] font-semibold text-primary-deep">
          {recovery.status === "booked" && bookedBy
            ? tf("slotFilled", { name: lang === "ar" ? bookedBy.nameAr : bookedBy.name })
            : recovery.status === "held"
              ? t("slotHeld") + (heldName ? ` · ${heldName}` : "")
              : recovery.status === "manual"
                ? t("slotManual")
                : t("slotOpen")}
        </div>
        <div className="truncate text-[11px] text-ink-soft">
          {recovery.status === "booked" && bookedBy
            ? `${bookedBy.price.toLocaleString(lang === "ar" ? "ar-EG" : "en-US")} EGP · ${t("revenueRecovered")}`
            : `${appt.durationMin} min · ${lang === "ar" ? "وكيل الاسترداد يراقب هذا المعاد" : "Recovery Agent is watching this slot"}`}
        </div>
      </div>
      <Badge tone={state.tone}>
        {state.icon}
        {recovery.status === "booked" ? t("slotBooked") : recovery.status === "held" ? t("slotHeld") : recovery.status === "manual" ? t("slotManual") : t("slotOpen")}
      </Badge>
    </div>
  );
}

export function treatmentLabel(treatment: string, lang: "en" | "ar"): string {
  const map: Record<string, [string, string]> = {
    filling: ["Filling", "حشو"],
    cleaning: ["Cleaning", "تنظيف"],
    checkup: ["Check-up", "فحص"],
    root_canal: ["Root canal", "علاج جذور"],
    extraction: ["Extraction", "خلع"],
    whitening: ["Whitening", "تبييض"],
  };
  const e = map[treatment] ?? [treatment, treatment];
  return lang === "ar" ? e[1] : e[0];
}
