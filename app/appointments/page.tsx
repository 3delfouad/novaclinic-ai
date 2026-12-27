"use client";

import { useMemo, useState } from "react";
import { CalendarCheck, ChevronRight, Filter, X } from "lucide-react";
import { useDemo, computeRisk } from "@/lib/store";
import { useT, fmtTime, type DictKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Badge, Button } from "@/components/ui/primitives";
import { RiskPanel } from "@/components/live/risk-panel";
import { treatmentLabel } from "@/components/live/schedule-panel";
import type { Appointment } from "@/lib/engine/types";

type FilterKey = "all" | "today" | "tomorrow" | "high";

export default function AppointmentsPage() {
  const { lang, t, tf } = useT();
  const appointments = useDemo((s) => s.appointments);
  const requestConfirmation = useDemo((s) => s.requestConfirmation);
  const staffCancel = useDemo((s) => s.staffCancel);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [selected, setSelected] = useState<Appointment | null>(null);

  const day0 = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }, []);

  const rows = useMemo(() => {
    const list = appointments.map((a) => ({ apt: a, risk: computeRisk(a) }));
    list.sort((x, y) => {
      const ax = new Date(x.apt.start).getTime();
      const ay = new Date(y.apt.start).getTime();
      // future appointments first (closest first), then past
      const fx = ax > day0 ? 0 : 1;
      const fy = ay > day0 ? 0 : 1;
      if (fx !== fy) return fx - fy;
      return fx === 0 ? ax - ay : ay - ax;
    });
    const filtered = list.filter(({ apt, risk }) => {
      const s = new Date(apt.start).getTime();
      if (filter === "today") return s >= day0 && s < day0 + 86_400_000;
      if (filter === "tomorrow") return s >= day0 + 86_400_000 && s < day0 + 2 * 86_400_000;
      if (filter === "high")
        return (apt.status === "booked" || apt.status === "confirmed") && risk.level === "high";
      return true;
    });
    return filtered;
  }, [appointments, filter, day0]);

  const FILTERS: { key: FilterKey; labelKey: DictKey }[] = [
    { key: "all", labelKey: "filterAll" },
    { key: "today", labelKey: "filterToday" },
    { key: "tomorrow", labelKey: "filterTomorrow" },
    { key: "high", labelKey: "filterHigh" },
  ];

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 lg:py-8">
      <header className="mb-5">
        <h1 className="text-2xl font-bold text-primary-deep sm:text-3xl">{t("apptsTitle")}</h1>
        <p className="mt-1 text-sm text-ink-soft">{t("apptsSub")}</p>
      </header>

      {/* Filter chips */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Filter className="h-4 w-4 text-ink-faint" />
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
              filter === f.key
                ? "border-primary bg-primary text-white"
                : "border-line bg-white text-ink-soft hover:border-accent"
            )}
          >
            {t(f.labelKey)}
          </button>
        ))}
      </div>

      {/* List */}
      {rows.length === 0 ? (
        <p className="py-12 text-center text-sm text-ink-faint">{t("noAppointments")}</p>
      ) : (
        <ul className="space-y-2">
          {rows.map(({ apt, risk }) => (
            <li key={apt.id}>
              <button
                onClick={() => setSelected(apt)}
                className="flex w-full flex-wrap items-center gap-x-3 gap-y-1.5 rounded-2xl border border-line bg-white px-4 py-3 text-start transition-colors hover:border-accent"
              >
                <div className="min-w-[120px]">
                  <div className="text-[13px] font-bold tabular-nums text-primary-deep">
                    {fmtTime(lang, apt.start)}
                  </div>
                  <div className="text-[11px] text-ink-faint">
                    {new Date(apt.start).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB", {
                      day: "numeric",
                      month: "short",
                    })}
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14px] font-semibold text-ink">
                    {lang === "ar" ? apt.patientNameAr : apt.patientName}
                  </div>
                  <div className="truncate text-xs text-ink-faint">
                    {treatmentLabel(apt.treatment, lang)} · {apt.durationMin} min ·{" "}
                    {apt.price.toLocaleString(lang === "ar" ? "ar-EG" : "en-US")} EGP
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {apt.status === "booked" || apt.status === "confirmed" ? (
                    <Badge tone={risk.level === "high" ? "high" : risk.level === "medium" ? "medium" : "low"}>
                      {t("riskTitle")} {risk.score}
                    </Badge>
                  ) : null}
                  <Badge
                    tone={
                      apt.status === "confirmed"
                        ? "ok"
                        : apt.status === "cancelled"
                          ? "high"
                          : apt.status === "completed"
                            ? "low"
                            : "default"
                    }
                  >
                    {statusLabel(apt.status, t)}
                  </Badge>
                  <ChevronRight className="h-4 w-4 shrink-0 text-ink-faint rtl:-scale-x-100" />
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Drawer */}
      {selected ? (
        <AppointmentDrawer
          apt={selected}
          onClose={() => setSelected(null)}
          requestConfirmation={requestConfirmation}
          staffCancel={staffCancel}
        />
      ) : null}
    </div>
  );
}

function statusLabel(status: Appointment["status"], t: ReturnType<typeof useT>["t"]): string {
  if (status === "booked") return t("statusBooked");
  if (status === "confirmed") return t("statusConfirmed");
  if (status === "cancelled") return t("statusCancelled");
  if (status === "completed") return t("statusCompleted");
  if (status === "no_show") return t("statusNoShow");
  return t("statusOpen");
}

function AppointmentDrawer({
  apt,
  onClose,
  requestConfirmation,
  staffCancel,
}: {
  apt: Appointment;
  onClose: () => void;
  requestConfirmation: (patientId: string) => void;
  staffCancel: (patientId: string) => void;
}) {
  const { lang, t, tf } = useT();
  const risk = computeRisk(apt);
  const actionable = apt.status === "booked" || apt.status === "confirmed";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal>
      <button className="absolute inset-0 bg-primary-deep/45" onClick={onClose} aria-label={t("close")} />
      <div className="relative max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-line bg-white p-5 shadow-[var(--shadow-pop)] sm:rounded-3xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-primary-deep">{t("apptDetails")}</h2>
            <p className="mt-0.5 text-sm font-medium text-ink">
              {lang === "ar" ? apt.patientNameAr : apt.patientName} ·{" "}
              <span className="font-normal text-ink-soft">{treatmentLabel(apt.treatment, lang)}</span>
            </p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-ink-soft hover:bg-accent-soft" aria-label={t("close")}>
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Info grid */}
        <dl className="mb-4 grid grid-cols-2 gap-2.5 text-[13px]">
          <Field label={t("time")} value={`${fmtTime(lang, apt.start)} · ${new Date(apt.start).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB", { weekday: "short", day: "numeric", month: "short" })}`} />
          <Field label={t("price")} value={`${apt.price.toLocaleString(lang === "ar" ? "ar-EG" : "en-US")} EGP`} />
          <Field label={t("status")} value={statusLabel(apt.status, t)} />
          <Field
            label={t("risk")}
            value={`${risk.score}/100 · ${risk.level === "high" ? t("riskHigh") : risk.level === "medium" ? t("riskMedium") : t("riskLow")}`}
          />
          <Field label={t("treatment")} value={`${treatmentLabel(apt.treatment, lang)} · ${apt.durationMin} min`} />
          <Field label={t("bookedAgo").replace("{n}", String(apt.bookedDaysAgo))} value={apt.bookedDaysAgo === 0 ? (lang === "ar" ? "اليوم" : "Today") : tf("bookedAgo", { n: apt.bookedDaysAgo })} />
        </dl>

        {/* History & confirmation state */}
        <div className="mb-4 space-y-1.5 rounded-xl bg-canvas px-3.5 py-3 text-[12px] text-ink-soft">
          <p>
            {apt.confirmed ? `✓ ${t("confirmedByPatient")}` : actionable ? `⏳ ${t("awaitingConfirmation")}` : "—"}
          </p>
          <p>
            {apt.firstVisit ? t("firstVisitPatient") : t("returningPatient")}
            {apt.noShows + apt.lateCancellations > 0
              ? ` · ${apt.noShows} ${t("pastNoShows")} · ${apt.lateCancellations} ${t("lateCancels")}`
              : ` · ${t("noPastIssues")}`}
          </p>
        </div>

        {/* Risk factors */}
        {actionable ? (
          <div className="mb-4 rounded-xl border border-line px-3.5 py-3">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-ink-faint">{t("riskFactors")}</p>
            <RiskPanel risk={risk} />
          </div>
        ) : null}

        {/* Agent actions */}
        {actionable ? (
          <div>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-ink-faint">{t("agentActions")}</p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => requestConfirmation(apt.patientId)} disabled={apt.confirmed}>
                <CalendarCheck className="h-3.5 w-3.5" />
                {t("sendConfirmation")}
              </Button>
              <Button size="sm" variant="outline" onClick={() => staffCancel(apt.patientId)}>
                {t("cancelAppt")}
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line bg-canvas px-3 py-2">
      <dt className="text-[10px] font-bold uppercase tracking-wide text-ink-faint">{label}</dt>
      <dd className="mt-0.5 font-semibold text-ink">{value}</dd>
    </div>
  );
}
