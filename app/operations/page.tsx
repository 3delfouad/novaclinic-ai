"use client";

import { useMemo, useState } from "react";
import {
  Bot,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  MessageSquareHeart,
  Search,
  ShieldCheck,
} from "lucide-react";
import { useDemo } from "@/lib/store";
import { useT, fmtDateTime } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Badge, Button, Card, CardHeader, CardSub, CardTitle } from "@/components/ui/primitives";
import { ActivityFeed } from "@/components/live/activity-feed";
import type { AgentId, AuditEntry, StaffTask } from "@/lib/engine/types";

export default function OperationsPage() {
  const { lang, t } = useT();
  const tasks = useDemo((s) => s.tasks);
  const auditLog = useDemo((s) => s.auditLog);
  const recovery = useDemo((s) => s.recovery);
  const chats = useDemo((s) => s.chats);
  const [query, setQuery] = useState("");

  const openTasks = tasks.filter((x) => x.status === "open");
  const closedTasks = tasks.filter((x) => x.status !== "open");

  const auditFiltered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = [...auditLog].reverse();
    if (!q) return base;
    return base.filter((e: AuditEntry) =>
      [e.agent, e.event, e.inputs, e.decision, e.reason, e.result, e.inputsAr, e.decisionAr, e.reasonAr, e.resultAr]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [auditLog, query]);

  const commActive = Object.values(chats).some((c) => c.length > 0);

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 lg:py-8">
      <header className="mb-5">
        <h1 className="text-2xl font-bold text-primary-deep sm:text-3xl">{t("opsTitle")}</h1>
        <p className="mt-1 text-sm text-ink-soft">{t("opsSub")}</p>
      </header>

      {/* Agent cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <AgentCard
          agent="protection"
          title={t("agentProtection")}
          desc={t("agentProtectionDesc")}
          icon={<ShieldCheck className="h-5 w-5" />}
          state="active"
        />
        <AgentCard
          agent="recovery"
          title={t("agentRecovery")}
          desc={t("agentRecoveryDesc")}
          icon={<CalendarClock className="h-5 w-5" />}
          state={recovery ? (recovery.status === "held" ? "acting" : "active") : "idle"}
        />
        <AgentCard
          agent="communication"
          title={t("agentCommunication")}
          desc={t("agentCommunicationDesc")}
          icon={<MessageSquareHeart className="h-5 w-5" />}
          state={commActive ? "active" : "idle"}
        />
      </div>

      {/* Activity + tasks */}
      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-primary" />
              {t("activityFeed")}
            </CardTitle>
          </CardHeader>
          <div className="max-h-[420px] overflow-y-auto px-4 pb-4 sm:px-5">
            <ActivityFeed limit={30} />
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-primary" />
              {t("staffTasks")}
            </CardTitle>
            <CardSub>{t("escDesc")}</CardSub>
          </CardHeader>
          <div className="max-h-[420px] space-y-2 overflow-y-auto px-4 pb-4 sm:px-5">
            {openTasks.length === 0 && closedTasks.length === 0 ? (
              <p className="py-6 text-center text-xs text-ink-faint">{t("noTasks")}</p>
            ) : null}
            {openTasks.map((task) => (
              <TaskRow key={task.id} task={task} />
            ))}
            {closedTasks.map((task) => (
              <TaskRow key={task.id} task={task} />
            ))}
          </div>
        </Card>
      </div>

      {/* Audit log */}
      <Card className="mt-5">
        <CardHeader>
          <CardTitle>{t("auditLog")}</CardTitle>
          <div className="relative mt-2">
            <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("auditSearch")}
              className="w-full rounded-xl border border-line bg-white py-2 pe-3 ps-9 text-sm outline-none placeholder:text-ink-faint focus:border-accent"
            />
          </div>
        </CardHeader>
        <div className="overflow-x-auto px-4 pb-4 sm:px-5">
          {auditFiltered.length === 0 ? (
            <p className="py-8 text-center text-xs text-ink-faint">{t("noAudit")}</p>
          ) : (
            <table className="w-full min-w-[760px] border-collapse text-start text-[12px]">
              <thead>
                <tr className="text-[10px] uppercase tracking-wide text-ink-faint">
                  <th className="border-b border-line px-2 py-2 text-start font-bold">{t("colTime")}</th>
                  <th className="border-b border-line px-2 py-2 text-start font-bold">{t("colAgent")}</th>
                  <th className="border-b border-line px-2 py-2 text-start font-bold">{t("colEvent")}</th>
                  <th className="border-b border-line px-2 py-2 text-start font-bold">{t("colInputs")}</th>
                  <th className="border-b border-line px-2 py-2 text-start font-bold">{t("colDecision")}</th>
                  <th className="border-b border-line px-2 py-2 text-start font-bold">{t("colReason")}</th>
                  <th className="border-b border-line px-2 py-2 text-start font-bold">{t("colResult")}</th>
                </tr>
              </thead>
              <tbody>
                {auditFiltered.slice(0, 120).map((e) => (
                  <tr key={e.id} className="align-top hover:bg-canvas">
                    <td className="whitespace-nowrap border-b border-line/60 px-2 py-2 text-ink-faint tabular-nums">
                      {fmtDateTime(lang, e.time)}
                    </td>
                    <td className="border-b border-line/60 px-2 py-2">
                      <Badge tone={e.agent === "protection" ? "default" : e.agent === "recovery" ? "accent" : e.agent === "staff" ? "medium" : "ok"}>
                        {agentShort(e.agent, lang)}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap border-b border-line/60 px-2 py-2 font-semibold text-primary-deep">
                      {e.event}
                    </td>
                    <td className="border-b border-line/60 px-2 py-2 text-ink-soft">{lang === "ar" ? e.inputsAr : e.inputs}</td>
                    <td className="border-b border-line/60 px-2 py-2 text-ink-soft">{lang === "ar" ? e.decisionAr : e.decision}</td>
                    <td className="border-b border-line/60 px-2 py-2 text-ink-soft">{lang === "ar" ? e.reasonAr : e.reason}</td>
                    <td className="border-b border-line/60 px-2 py-2 text-ink">{lang === "ar" ? e.resultAr : e.result}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>
    </div>
  );
}

function agentShort(agent: AgentId | "staff", lang: "en" | "ar"): string {
  if (agent === "protection") return lang === "ar" ? "الحماية" : "Protection";
  if (agent === "recovery") return lang === "ar" ? "الاسترداد" : "Recovery";
  if (agent === "staff") return lang === "ar" ? "الموظفون" : "Staff";
  return lang === "ar" ? "التواصل" : "Communication";
}

function AgentCard({
  agent,
  title,
  desc,
  icon,
  state,
}: {
  agent: AgentId;
  title: string;
  desc: string;
  icon: React.ReactNode;
  state: "active" | "idle" | "acting";
}) {
  const { t } = useT();
  const color =
    agent === "protection"
      ? "bg-primary-soft text-primary"
      : agent === "recovery"
        ? "bg-accent-soft text-primary-deep"
        : "bg-status-ok-soft text-status-ok";
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl", color)}>{icon}</span>
        <Badge tone={state === "acting" ? "medium" : state === "active" ? "ok" : "default"}>
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              state === "acting" ? "bg-status-warn soft-blink" : state === "active" ? "bg-status-ok" : "bg-ink-faint"
            )}
          />
          {state === "acting" ? t("statusActing") : state === "active" ? t("statusActive") : t("statusIdle")}
        </Badge>
      </div>
      <h3 className="mt-3 text-sm font-bold text-ink">{title}</h3>
      <p className="mt-1 text-xs leading-relaxed text-ink-soft">{desc}</p>
    </Card>
  );
}

function TaskRow({ task }: { task: StaffTask }) {
  const { lang, t } = useT();
  const approve = useDemo((s) => s.approveTask);
  const resolve = useDemo((s) => s.resolveTask);

  return (
    <div
      className={cn(
        "rounded-xl border px-3.5 py-3",
        task.status === "open" ? "border-status-warn/40 bg-status-warn-soft/40" : "border-line bg-white opacity-75"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold leading-snug text-ink">
            {lang === "ar" ? task.titleAr : task.title}
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-ink-soft">
            {lang === "ar" ? task.detailAr : task.detail}
          </p>
          <p className="mt-1 text-[10px] text-ink-faint">
            {lang === "ar" ? task.patientNameAr : task.patientName} · {fmtDateTime(lang, task.createdAt)}
          </p>
        </div>
        <Badge tone={task.status === "open" ? "medium" : task.status === "approved" ? "ok" : "low"}>
          {task.status === "open" ? t("open") : task.status === "approved" ? t("approved") : t("resolved")}
        </Badge>
      </div>
      {task.status === "open" ? (
        <div className="mt-2.5 flex gap-2">
          <Button size="sm" variant="success" onClick={() => approve(task.id)}>
            <CheckCircle2 className="h-3.5 w-3.5" />
            {t("approve")}
          </Button>
          <Button size="sm" variant="outline" onClick={() => resolve(task.id)}>
            {t("resolve")}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
