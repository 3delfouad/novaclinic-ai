"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  Clock,
  PiggyBank,
  ShieldAlert,
  Timer,
} from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useDemo, computeRisk, computeKpis } from "@/lib/store";
import { useT, fmtEgp, fmtNum } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Badge, Card, CardHeader, CardSub, CardTitle } from "@/components/ui/primitives";
import { treatmentLabel } from "@/components/live/schedule-panel";
import { fmtTime } from "@/lib/i18n";

export default function OverviewPage() {
  const { lang, t } = useT();
  const appointments = useDemo((s) => s.appointments);
  const history = useDemo((s) => s.history);
  const live = useDemo((s) => s.live);
  const responseTimes = useDemo((s) => s.responseTimes);
  const tasks = useDemo((s) => s.tasks);

  const kpis = computeKpis({ history, live, responseTimes, tasks });

  const now = Date.now();
  const future = appointments.filter(
    (a) => (a.status === "booked" || a.status === "confirmed") && new Date(a.start).getTime() > now
  );
  const highRisk = future
    .map((a) => ({ apt: a, risk: computeRisk(a) }))
    .filter((x) => x.risk.level === "high")
    .sort((a, b) => b.risk.score - a.risk.score)
    .slice(0, 4);

  const chartData = history.map((d) => ({
    date: d.date.slice(5),
    lost: d.revenueLost,
    recovered: d.revenueRecovered,
    noShows: d.noShows,
  }));

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:py-8">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-primary-deep sm:text-3xl">NovaClinic AI — {t("navOverview")}</h1>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-2 text-sm text-ink-soft">
          {t("clinicName")} · {t("simulatedData")} · {t("last30")}
        </p>
      </header>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        <KpiCard
          icon={<ShieldAlert className="h-4 w-4" />}
          label={t("kpiNoShowRate")}
          value={`${kpis.noShowRate.toFixed(1)}%`}
          desc={t("kpiNoShowDesc")}
          tone="danger"
        />
        <KpiCard
          icon={<CalendarCheck className="h-4 w-4" />}
          label={t("kpiSlotsRecovered")}
          value={fmtNum(lang, kpis.slotsRecovered)}
          desc={t("kpiSlotsDesc")}
          tone="ok"
        />
        <KpiCard
          icon={<Timer className="h-4 w-4" />}
          label={t("kpiAvgResponse")}
          value={lang === "ar" ? `${fmtNum(lang, Math.round(kpis.avgResponseMin))} د` : `${kpis.avgResponseMin.toFixed(1)} min`}
          desc={t("kpiRespDesc")}
          tone="primary"
        />
        <KpiCard
          icon={<PiggyBank className="h-4 w-4" />}
          label={t("kpiRevenueRecovered")}
          value={fmtEgp(lang, kpis.revenueRecovered)}
          desc={t("kpiRevenueDesc")}
          tone="ok"
        />
        <KpiCard
          icon={<Clock className="h-4 w-4" />}
          label={t("kpiStaffHoursSaved")}
          value={lang === "ar" ? `${fmtNum(lang, Math.round(kpis.staffHoursSaved))} س` : `${Math.round(kpis.staffHoursSaved)} h`}
          desc={t("kpiHoursDesc")}
          tone="primary"
        />
        <KpiCard
          icon={<BadgeCheck className="h-4 w-4" />}
          label={t("kpiRecoverySuccess")}
          value={`${Math.min(100, kpis.recoverySuccessRate).toFixed(0)}%`}
          desc={t("kpiSuccessDesc")}
          tone="primary"
        />
      </div>

      {/* Charts */}
      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("revenueLostVsRecovered")}</CardTitle>
            <CardSub>{t("simulatedData")} · {t("last30")}</CardSub>
          </CardHeader>
          <div className="h-64 px-2 pb-3 sm:px-4" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                <defs>
                  <linearGradient id="lost" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#dc2626" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#dc2626" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="rec" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6d28d9" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#6d28d9" stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5f2" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#8b87a0" }} interval={4} />
                <YAxis tick={{ fontSize: 10, fill: "#8b87a0" }} width={44} />
                <Tooltip
                  contentStyle={{ fontSize: 12, borderRadius: 12, border: "1px solid #e7e5f2" }}
                  formatter={(v: unknown, name: unknown) => [
                    `${Number(v ?? 0).toLocaleString("en-US")} EGP`,
                    name === "lost" ? (lang === "ar" ? "مفقود" : "Lost") : lang === "ar" ? "مسترد" : "Recovered",
                  ]}
                />
                <Legend
                  formatter={(name: string) =>
                    name === "lost" ? (lang === "ar" ? "إيراد مفقود" : "Revenue lost") : lang === "ar" ? "إيراد مسترد" : "Revenue recovered"
                  }
                />
                <Area type="monotone" dataKey="lost" stroke="#dc2626" strokeWidth={2} fill="url(#lost)" />
                <Area type="monotone" dataKey="recovered" stroke="#6d28d9" strokeWidth={2} fill="url(#rec)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("noShowsPerDay")}</CardTitle>
            <CardSub>{t("simulatedData")} · {t("last30")}</CardSub>
          </CardHeader>
          <div className="h-64 px-2 pb-3 sm:px-4" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5f2" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#8b87a0" }} interval={4} />
                <YAxis tick={{ fontSize: 10, fill: "#8b87a0" }} width={30} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ fontSize: 12, borderRadius: 12, border: "1px solid #e7e5f2" }}
                  formatter={(v: unknown) => [Number(v ?? 0), lang === "ar" ? "غيابات" : "No-shows"]}
                />
                <Bar dataKey="noShows" fill="#a78bfa" radius={[4, 4, 0, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* High-risk alerts */}
      <Card className="mt-5">
        <CardHeader className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-status-danger" />
              {t("highRiskAlerts")}
            </CardTitle>
            <CardSub>{t("riskDisclaimer")}</CardSub>
          </div>
          <Link
            href="/appointments"
            className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            {t("viewAll")}
            <ArrowRight className="h-3.5 w-3.5 rtl:-scale-x-100" />
          </Link>
        </CardHeader>
        <div className="px-4 pb-4 sm:px-5">
          {highRisk.length === 0 ? (
            <p className="py-5 text-center text-sm text-ink-faint">{t("noAlerts")}</p>
          ) : (
            <ul className="space-y-2">
              {highRisk.map(({ apt, risk }) => (
                <li
                  key={apt.id}
                  className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-status-danger/25 bg-status-danger-soft/40 px-3 py-2.5"
                >
                  <span className="text-[13px] font-semibold text-ink">
                    {lang === "ar" ? apt.patientNameAr : apt.patientName}
                  </span>
                  <span className="text-xs text-ink-soft">
                    {treatmentLabel(apt.treatment, lang)} · {fmtTime(lang, apt.start)}
                  </span>
                  <span className="ms-auto flex items-center gap-2">
                    <Badge tone="high">
                      {t("riskTitle")} {risk.score} · {t("riskHigh")}
                    </Badge>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>
    </div>
  );
}

function KpiCard({
  icon,
  label,
  value,
  desc,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  desc: string;
  tone: "danger" | "ok" | "primary";
}) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2">
        <span
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-xl",
            tone === "danger" && "bg-status-danger-soft text-status-danger",
            tone === "ok" && "bg-status-ok-soft text-status-ok",
            tone === "primary" && "bg-primary-soft text-primary"
          )}
        >
          {icon}
        </span>
        <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-soft">{label}</span>
      </div>
      <div className="mt-2.5 text-xl font-bold tabular-nums text-primary-deep sm:text-2xl">{value}</div>
      <div className="mt-0.5 text-[11px] text-ink-faint">{desc}</div>
    </Card>
  );
}
