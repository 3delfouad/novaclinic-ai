"use client";

import { useMemo, useState } from "react";
import { Search, UserRound } from "lucide-react";
import { useDemo, computeRisk } from "@/lib/store";
import { useT, fmtTime, fmtDate } from "@/lib/i18n";
import { Badge, Card } from "@/components/ui/primitives";
import { treatmentLabel } from "@/components/live/schedule-panel";
import { AHMED_ID, MOHAMED_ID } from "@/lib/engine/seed";
import type { Appointment } from "@/lib/engine/types";

interface PatientRow {
  id: string;
  name: string;
  nameAr: string;
  phone?: string;
  appts: Appointment[];
  waitlistSince?: number;
  noShows: number;
  lateCancels: number;
  firstVisit: boolean;
}

export default function PatientsPage() {
  const { lang, t, tf } = useT();
  const appointments = useDemo((s) => s.appointments);
  const waitlist = useDemo((s) => s.waitlist);
  const [query, setQuery] = useState("");

  const rows = useMemo<PatientRow[]>(() => {
    // Merge appointment-derived patients with waitlist-only patients
    const map = new Map<string, PatientRow>();
    for (const a of appointments) {
      const r =
        map.get(a.patientId) ??
        ({
          id: a.patientId,
          name: a.patientName,
          nameAr: a.patientNameAr,
          appts: [],
          noShows: a.noShows,
          lateCancels: a.lateCancellations,
          firstVisit: a.firstVisit,
        } as PatientRow);
      r.appts.push(a);
      r.noShows = Math.max(r.noShows, a.noShows);
      r.lateCancels = Math.max(r.lateCancels, a.lateCancellations);
      map.set(a.patientId, r);
    }
    for (const w of waitlist) {
      const r = map.get(w.patientId);
      if (r) {
        r.waitlistSince = w.daysWaiting;
        r.phone = w.phone;
      } else {
        map.set(w.patientId, {
          id: w.patientId,
          name: w.name,
          nameAr: w.nameAr,
          phone: w.phone,
          appts: [],
          waitlistSince: w.daysWaiting,
          noShows: w.noShows,
          lateCancels: 0,
          firstVisit: true,
        });
      }
    }
    const list = [...map.values()];
    // Scenario stars first, then alphabetical
    list.sort((a, b) => {
      const rank = (id: string) => (id === AHMED_ID || id === MOHAMED_ID ? 0 : 1);
      return rank(a.id) - rank(b.id) || a.name.localeCompare(b.name);
    });
    return list;
  }, [appointments, waitlist]);

  const q = query.trim().toLowerCase();
  const filtered = q
    ? rows.filter((r) => `${r.name} ${r.nameAr}`.toLowerCase().includes(q))
    : rows;

  const now = Date.now();

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-6 sm:px-6 lg:py-8">
      <header className="mb-5">
        <h1 className="text-2xl font-bold text-primary-deep sm:text-3xl">{t("patientsTitle")}</h1>
        <p className="mt-1 text-sm text-ink-soft">{t("patientsSub")}</p>
      </header>

      <div className="relative mb-4 max-w-sm">
        <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("searchPatients")}
          className="w-full rounded-xl border border-line bg-white py-2.5 pe-3 ps-9 text-sm outline-none placeholder:text-ink-faint focus:border-accent"
        />
      </div>

      {filtered.length === 0 ? (
        <p className="py-12 text-center text-sm text-ink-faint">{t("noPatientsMatch")}</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {filtered.map((r) => {
            const upcoming = r.appts.filter(
              (a) => (a.status === "booked" || a.status === "confirmed") && new Date(a.start).getTime() > now
            );
            const last = r.appts[r.appts.length - 1];
            const risk = upcoming.length > 0 ? computeRisk(upcoming[0]) : null;
            return (
              <Card key={r.id} className="p-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                    <UserRound className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[14px] font-bold text-ink">{lang === "ar" ? r.nameAr : r.name}</span>
                      {upcoming.length > 0 ? (
                        <Badge tone={risk?.level === "high" ? "high" : risk?.level === "medium" ? "medium" : "low"}>
                          {t("riskTitle")} {risk?.score}
                        </Badge>
                      ) : null}
                      {r.waitlistSince !== undefined ? (
                        <Badge tone="default">{tf("waitlistSince", { n: r.waitlistSince })}</Badge>
                      ) : null}
                    </div>
                    <p className="mt-1 text-[11px] text-ink-faint">
                      {r.phone ? `${t("phone")}: ${r.phone}` : last ? `${t("appointmentsHistory")}: ${r.appts.length}` : t("onWaitlist")}
                    </p>
                    {upcoming.length > 0 ? (
                      <p className="mt-1.5 text-xs text-ink-soft">
                        {treatmentLabel(upcoming[0].treatment, lang)} · {fmtDate(lang, upcoming[0].start)} · {fmtTime(lang, upcoming[0].start)}
                      </p>
                    ) : null}
                    <p className="mt-1.5 text-[11px] text-ink-faint">
                      {r.noShows + r.lateCancels > 0
                        ? `${r.noShows} ${t("pastNoShows")} · ${r.lateCancels} ${t("lateCancels")}`
                        : t("noPastIssues")}
                      {" · "}
                      {r.firstVisit ? t("firstVisitPatient") : t("returningPatient")}
                    </p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
