"use client";

import { Download } from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useDemo, computeKpis } from "@/lib/store";
import { useT, fmtEgp, fmtNum } from "@/lib/i18n";
import { Badge, Button, Card, CardHeader, CardSub, CardTitle } from "@/components/ui/primitives";

export default function ReportsPage() {
  const { lang, t } = useT();
  const history = useDemo((s) => s.history);
  const live = useDemo((s) => s.live);
  const responseTimes = useDemo((s) => s.responseTimes);
  const tasks = useDemo((s) => s.tasks);
  const appointments = useDemo((s) => s.appointments);
  const waitlist = useDemo((s) => s.waitlist);
  const auditLog = useDemo((s) => s.auditLog);

  const kpis = computeKpis({ history, live, responseTimes, tasks });

  const chartData = history.map((d) => ({
    date: d.date.slice(5),
    lost: d.revenueLost,
    recovered: d.revenueRecovered,
    recoveredSlots: d.recovered,
  }));

  const exportCsv = () => {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const lines: string[] = [];
    lines.push("section,metric,value");
    lines.push(`kpi,no_show_rate_percent,${kpis.noShowRate.toFixed(1)}`);
    lines.push(`kpi,slots_recovered,${kpis.slotsRecovered}`);
    lines.push(`kpi,avg_response_minutes,${kpis.avgResponseMin.toFixed(1)}`);
    lines.push(`kpi,revenue_recovered_egp,${Math.round(kpis.revenueRecovered)}`);
    lines.push(`kpi,revenue_lost_egp,${Math.round(kpis.revenueLostTotal)}`);
    lines.push(`kpi,staff_hours_saved,${kpis.staffHoursSaved.toFixed(1)}`);
    lines.push(`kpi,offers_sent,${kpis.offersSent}`);
    lines.push(`kpi,offers_accepted,${kpis.offersAccepted}`);
    lines.push("");
    lines.push("date,appointments,no_shows,cancellations,recovered,revenue_lost_egp,revenue_recovered_egp");
    for (const d of history) {
      lines.push(`${d.date},${d.appointments},${d.noShows},${d.cancellations},${d.recovered},${d.revenueLost},${d.revenueRecovered}`);
    }
    lines.push("");
    lines.push("appointment_id,patient,treatment,start,status,confirmed,price_egp");
    for (const a of appointments) {
      lines.push(
        [a.id, esc(a.patientName), a.treatment, a.start, a.status, String(a.confirmed), String(a.price)].join(",")
      );
    }
    lines.push("");
    lines.push("waitlist_id,patient,treatment,urgency,days_waiting,price_egp,fast_responder");
    for (const w of waitlist) {
      lines.push(
        [w.id, esc(w.name), w.treatment, w.urgency, String(w.daysWaiting), String(w.price), String(w.fastResponder)].join(",")
      );
    }
    lines.push("");
    lines.push("time,agent,event,inputs,decision,reason,result");
    for (const e of auditLog) {
      lines.push(
        [new Date(e.time).toISOString(), e.agent, e.event, esc(e.inputs), esc(e.decision), esc(e.reason), esc(e.result)].join(",")
      );
    }

    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "novaclinic-report.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const roadmap = [
    { title: t("roadmapMl"), desc: t("roadmapMlDesc"), emoji: "🧪" },
    { title: t("roadmapWhatsapp"), desc: t("roadmapWhatsappDesc"), emoji: "💬" },
    { title: t("roadmapIntegrations"), desc: t("roadmapIntegrationsDesc"), emoji: "🔗" },
  ];

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 lg:py-8">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-primary-deep sm:text-3xl">{t("reportsTitle")}</h1>
          <p className="mt-1 text-sm text-ink-soft">{t("reportsSub")}</p>
        </div>
        <Button onClick={exportCsv} size="sm">
          <Download className="h-3.5 w-3.5" />
          {t("exportCsv")}
        </Button>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("revenueLostVsRecovered")}</CardTitle>
            <CardSub>
              {t("last30")} · {t("simulatedData")}
            </CardSub>
          </CardHeader>
          <div className="h-64 px-2 pb-3 sm:px-4" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                <defs>
                  <linearGradient id="r-lost" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#dc2626" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#dc2626" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="r-rec" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6d28d9" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#6d28d9" stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5f2" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#8b87a0" }} interval={4} />
                <YAxis tick={{ fontSize: 10, fill: "#8b87a0" }} width={44} />
                <Tooltip
                  contentStyle={{ fontSize: 12, borderRadius: 12, border: "1px solid #e7e5f2" }}
                  formatter={(v: unknown) => [`${Number(v ?? 0).toLocaleString("en-US")} EGP`, t("revenue")]}
                />
                <Legend
                  formatter={(name: string) =>
                    name === "lost"
                      ? lang === "ar"
                        ? "إيراد مفقود"
                        : "Revenue lost"
                      : lang === "ar"
                        ? "إيراد مسترد"
                        : "Revenue recovered"
                  }
                />
                <Area type="monotone" dataKey="lost" stroke="#dc2626" strokeWidth={2} fill="url(#r-lost)" />
                <Area type="monotone" dataKey="recovered" stroke="#6d28d9" strokeWidth={2} fill="url(#r-rec)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("recoveredPerDay")}</CardTitle>
            <CardSub>
              {t("last30")} · {t("simulatedData")}
            </CardSub>
          </CardHeader>
          <div className="h-64 px-2 pb-3 sm:px-4" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5f2" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#8b87a0" }} interval={4} />
                <YAxis tick={{ fontSize: 10, fill: "#8b87a0" }} width={30} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ fontSize: 12, borderRadius: 12, border: "1px solid #e7e5f2" }}
                  formatter={(v: unknown) => [Number(v ?? 0), t("slots")]}
                />
                <Bar dataKey="recoveredSlots" fill="#a78bfa" radius={[4, 4, 0, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Summary numbers */}
      <Card className="mt-4">
        <CardHeader>
          <CardTitle>{t("navOverview")}</CardTitle>
          <CardSub>{t("simulatedData")}</CardSub>
        </CardHeader>
        <div className="grid grid-cols-2 gap-3 px-4 pb-4 sm:grid-cols-4 sm:px-5">
          <Num label={t("kpiRevenueRecovered")} value={fmtEgp(lang, kpis.revenueRecovered)} tone="ok" />
          <Num label={t("kpiSlotsRecovered")} value={fmtNum(lang, kpis.slotsRecovered)} tone="primary" />
          <Num label={t("liveMetricOffers")} value={`${kpis.offersAccepted}/${kpis.offersSent}`} tone="primary" />
          <Num label={t("kpiStaffHoursSaved")} value={`${Math.round(kpis.staffHoursSaved)} h`} tone="primary" />
        </div>
      </Card>

      {/* Roadmap */}
      <Card className="mt-4">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {t("roadmap")}
            <Badge tone="medium">{t("futureWorkBadge")}</Badge>
          </CardTitle>
          <CardSub>{lang === "ar" ? "لم يُبنَ بعد — يُعرض كخطة فقط." : "Not built yet — shown as plan only."}</CardSub>
        </CardHeader>
        <div className="grid grid-cols-1 gap-3 px-4 pb-4 sm:px-5 md:grid-cols-3">
          {roadmap.map((r) => (
            <div key={r.title} className="rounded-2xl border border-dashed border-line bg-canvas px-4 py-3.5">
              <div className="text-xl">{r.emoji}</div>
              <h3 className="mt-1.5 text-sm font-bold text-ink">{r.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-soft">{r.desc}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function Num({ label, value, tone }: { label: string; value: string; tone: "ok" | "primary" }) {
  return (
    <div className="rounded-xl border border-line bg-canvas px-3.5 py-3">
      <div className="text-[10px] font-bold uppercase tracking-wide text-ink-faint">{label}</div>
      <div className={`mt-1 text-base font-bold tabular-nums ${tone === "ok" ? "text-status-ok" : "text-primary-deep"}`}>
        {value}
      </div>
    </div>
  );
}
