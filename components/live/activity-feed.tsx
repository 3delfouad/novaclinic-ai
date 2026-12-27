"use client";

import { Bot, CalendarClock, MessageSquareHeart, ShieldCheck } from "lucide-react";
import { useDemo } from "@/lib/store";
import { useT, fmtDateTime } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { AgentId } from "@/lib/engine/types";

const AGENT_ICON: Record<AgentId | "staff", typeof Bot> = {
  protection: ShieldCheck,
  recovery: CalendarClock,
  communication: MessageSquareHeart,
  staff: Bot,
};

const AGENT_TONE: Record<AgentId | "staff", string> = {
  protection: "bg-primary-soft text-primary",
  recovery: "bg-accent-soft text-primary-deep",
  communication: "bg-status-ok-soft text-status-ok",
  staff: "bg-status-warn-soft text-status-warn",
};

export function ActivityFeed({ limit = 8 }: { limit?: number }) {
  const { lang, t } = useT();
  const activities = useDemo((s) => s.activities);
  const items = [...activities].reverse().slice(0, limit);

  if (items.length === 0) {
    return <p className="px-1 py-6 text-center text-xs text-ink-faint">{t("noAudit")}</p>;
  }

  return (
    <ul className="space-y-1.5">
      {items.map((a) => {
        const Icon = AGENT_ICON[a.agent] ?? Bot;
        return (
          <li key={a.id} className="fade-in-up flex items-start gap-2.5 rounded-xl border border-line bg-white px-3 py-2">
            <span className={cn("mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg", AGENT_TONE[a.agent])}>
              <Icon className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[12px] leading-snug text-ink">{lang === "ar" ? a.textAr : a.text}</p>
              <p className="mt-0.5 text-[10px] text-ink-faint">{fmtDateTime(lang, a.time)}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
