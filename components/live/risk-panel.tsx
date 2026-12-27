"use client";

import { ShieldAlert } from "lucide-react";
import { useT, type DictKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { RiskResult } from "@/lib/engine/types";

// ── Risk factor breakdown — reusable (Live Demo, Appointments drawer) ────────
const FACTOR_KEYS: Record<string, DictKey> = {
  base: "factorBase",
  notConfirmed: "factorNotConfirmed",
  confirmed: "factorConfirmed",
  noShows: "factorNoShows",
  lateCancellations: "factorLateCancellations",
  bookedLongAgo: "factorBookedLongAgo",
  firstVisit: "factorFirstVisit",
};

export function RiskPanel({ risk, showDisclaimer = true }: { risk: RiskResult; showDisclaimer?: boolean }) {
  const { t } = useT();
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <span
          className={cn(
            "inline-flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold tabular-nums",
            risk.level === "high"
              ? "bg-status-danger-soft text-status-danger"
              : risk.level === "medium"
                ? "bg-status-warn-soft text-status-warn"
                : "bg-status-ok-soft text-status-ok"
          )}
        >
          {risk.score}
        </span>
        <div className="min-w-0">
          <div className="text-[13px] font-bold text-ink">
            {t("riskTitle")} —{" "}
            {risk.level === "high" ? t("riskHigh") : risk.level === "medium" ? t("riskMedium") : t("riskLow")}
          </div>
          {showDisclaimer ? (
            <div className="flex items-center gap-1 text-[11px] text-ink-faint">
              <ShieldAlert className="h-3 w-3 shrink-0" />
              {t("riskDisclaimer")}
            </div>
          ) : null}
        </div>
      </div>

      <ul className="space-y-1">
        {risk.factors.map((f) => (
          <li
            key={f.key}
            className={cn(
              "flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[12px]",
              f.points > 0 ? "bg-status-danger-soft/60" : f.points < 0 ? "bg-status-ok-soft/60" : "bg-canvas"
            )}
          >
            <span className="text-ink-soft">{t(FACTOR_KEYS[f.key] ?? "factorBase")}</span>
            <span
              className={cn(
                "font-bold tabular-nums",
                f.points > 0 ? "text-status-danger" : f.points < 0 ? "text-status-ok" : "text-ink-faint"
              )}
            >
              {f.points > 0 ? `+${f.points}` : f.points}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
