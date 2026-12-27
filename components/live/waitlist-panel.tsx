"use client";

import { useEffect, useState } from "react";
import { Hourglass, Lock, Play, TimerReset } from "lucide-react";
import { useDemo } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Badge, Button } from "@/components/ui/primitives";
import type { WaitlistScoreItem } from "@/lib/engine/types";

// ── Hold countdown: ticks down, auto-expires the hold via the store ──────────
export function HoldCountdown({ compact }: { compact?: boolean }) {
  const { lang, t } = useT();
  const recovery = useDemo((s) => s.recovery);
  const expireHold = useDemo((s) => s.expireHold);
  const [, tick] = useState(0);

  useEffect(() => {
    if (!recovery || recovery.status !== "held" || !recovery.holdExpiresAt) return;
    const iv = setInterval(() => {
      tick((x) => x + 1);
      const rec = useDemo.getState().recovery;
      if (rec && rec.status === "held" && (rec.holdExpiresAt ?? 0) <= Date.now()) {
        useDemo.getState().expireHold("timeout");
      }
    }, 250);
    return () => clearInterval(iv);
  }, [recovery?.status, recovery?.holdExpiresAt, recovery, expireHold]);

  if (!recovery || recovery.status !== "held" || !recovery.holdExpiresAt) return null;
  const left = Math.max(0, recovery.holdExpiresAt - Date.now());
  const mm = Math.floor(left / 60_000);
  const ss = Math.floor((left % 60_000) / 1000);
  const label = `${mm}:${ss.toString().padStart(2, "0")}`;
  const critical = left < 30_000;

  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-xl border px-3 py-2",
        critical ? "border-status-warn bg-status-warn-soft" : "border-accent bg-accent-soft"
      )}
      role="timer"
      aria-label={t("holdExpiresIn")}
    >
      <Hourglass className={cn("h-4 w-4", critical ? "text-status-warn soft-blink" : "text-primary")} />
      <span className="text-xs font-medium text-ink-soft">{t("holdExpiresIn")}</span>
      <span className={cn("text-sm font-bold tabular-nums", critical ? "text-status-warn" : "text-primary-deep")}>
        {label}
      </span>
      {!compact ? (
        <span className="ms-auto text-[10px] text-ink-faint">{lang === "ar" ? "٢ دقيقة" : "2:00"}</span>
      ) : null}
    </div>
  );
}

// ── Ranked waitlist panel (used by Live Demo + Slot Recovery page) ───────────
export function WaitlistPanel({ detailed }: { detailed?: boolean }) {
  const { lang, t, tf } = useT();
  const waitlist = useDemo((s) => s.waitlist);
  const recovery = useDemo((s) => s.recovery);
  const simulateNoReply = useDemo((s) => s.simulateNoReply);
  const simulateAccept = useDemo((s) => s.simulateAccept);
  const simulateDecline = useDemo((s) => s.simulateDecline);

  const ranking = recovery?.ranking;
  const bookedBy = recovery?.bookedBy;

  if (waitlist.length === 0 && !ranking) {
    return <p className="px-1 py-6 text-center text-xs text-ink-faint">{t("waitlistEmpty")}</p>;
  }

  return (
    <div className="space-y-2.5">
      {/* Outcome banner */}
      {recovery && recovery.status === "booked" && bookedBy ? (
        <div className="flex items-center gap-2.5 rounded-xl border-2 border-status-ok bg-status-ok-soft px-3 py-2.5">
          <Lock className="h-4 w-4 shrink-0 text-status-ok" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-bold text-status-ok">
              {tf("slotFilled", { name: lang === "ar" ? bookedBy.nameAr : bookedBy.name })}
            </div>
            <div className="text-[11px] text-ink-soft">
              {bookedBy.price.toLocaleString(lang === "ar" ? "ar-EG" : "en-US")} EGP · {t("revenueRecovered")}
            </div>
          </div>
        </div>
      ) : null}

      {recovery && recovery.status === "held" ? (
        <div className="space-y-2">
          <HoldCountdown />
          <div>
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-ink-faint">
              {t("simReplyNote")}
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              <Button variant="success" size="sm" onClick={simulateAccept}>
                {t("simAccept")}
              </Button>
              <Button variant="outline" size="sm" onClick={simulateNoReply} title={t("holdSimNote")}>
                <TimerReset className="h-3.5 w-3.5" />
                {t("simulateNoReply")}
              </Button>
              <Button variant="outline" size="sm" onClick={simulateDecline}>
                {t("simDecline")}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {recovery && recovery.status === "manual" ? (
        <div className="rounded-xl border border-status-warn bg-status-warn-soft px-3 py-2 text-[12px] font-medium text-status-warn">
          {t("slotManual")}
        </div>
      ) : null}

      {/* Ranked candidates */}
      {ranking && ranking.ranked.length > 0 ? (
        <ol className="space-y-2">
          {ranking.ranked.map((c, i) => {
            const held = recovery?.status === "held" && recovery.candidateEntryId === c.entry.id;
            const isBooked = recovery?.status === "booked" && bookedBy?.patientId === c.entry.patientId;
            return (
              <li
                key={c.entry.id}
                className={cn(
                  "rounded-xl border px-3 py-2.5 transition-colors",
                  isBooked
                    ? "border-status-ok bg-status-ok-soft"
                    : held
                      ? "border-accent bg-accent-soft slot-pulse"
                      : "border-line bg-white"
                )}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
                      i === 0 ? "bg-primary text-white" : "bg-primary-soft text-primary"
                    )}
                  >
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-semibold text-ink">
                      {lang === "ar" ? c.entry.nameAr : c.entry.name}
                    </div>
                    <div className="truncate text-[11px] text-ink-faint">
                      {treatmentShort(c.entry.treatment, lang)} · {t("urgency")}: {urgencyLabel(c.entry.urgency, lang)} ·{" "}
                      {tf("waitlistSince", { n: c.entry.daysWaiting })}
                    </div>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums",
                      c.score >= 80
                        ? "bg-status-ok-soft text-status-ok"
                        : c.score >= 60
                          ? "bg-primary-soft text-primary"
                          : "bg-line/60 text-ink-soft"
                    )}
                  >
                    {c.score}
                  </span>
                </div>
                {detailed || held ? (
                  <div className="mt-2 space-y-1 border-t border-line/60 pt-2">
                    <div className="text-[10px] font-semibold uppercase tracking-wide text-ink-faint">
                      {t("scoreBreakdown")}
                    </div>
                    <ScoreBars breakdown={c.breakdown} />
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
      ) : ranking && ranking.ranked.length === 0 ? (
        <p className="px-1 py-3 text-center text-xs text-ink-faint">{t("noOpenSlots")}</p>
      ) : (
        <div>
          <p className="mb-2 text-[11px] leading-relaxed text-ink-faint">{t("notRankedYet")}</p>
          <ul className="space-y-1.5">
            {waitlist.map((w) => (
              <li key={w.id} className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2">
                <Play className="h-3 w-3 shrink-0 rotate-90 text-ink-faint" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-medium text-ink">
                    {lang === "ar" ? w.nameAr : w.name}
                  </div>
                  <div className="truncate text-[11px] text-ink-faint">
                    {treatmentShort(w.treatment, lang)} · {t("urgency")}: {urgencyLabel(w.urgency, lang)} ·{" "}
                    {tf("waitlistSince", { n: w.daysWaiting })}
                  </div>
                </div>
                <Badge tone="default">{t("onWaitlist")}</Badge>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Excluded, with reasons */}
      {ranking && ranking.excluded.length > 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-canvas px-3 py-2.5">
          <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-ink-faint">
            {t("excluded")}
          </div>
          <ul className="space-y-1">
            {ranking.excluded.map((x) => (
              <li key={x.entry.id} className="flex items-start gap-1.5 text-[12px] leading-snug text-ink-soft">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-status-danger/70" />
                <span>
                  <span className="font-medium text-ink">
                    {lang === "ar" ? x.entry.nameAr : x.entry.name}
                  </span>{" "}
                  — {excludedReason(x.reason, t)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function ScoreBars({ breakdown }: { breakdown: WaitlistScoreItem[] }) {
  const { lang } = useT();
  return (
    <div className="grid gap-1">
      {breakdown.map((b) => (
        <div key={b.key} className="flex items-center gap-2 text-[11px]">
          <span className="w-28 shrink-0 truncate text-ink-faint">{lang === "ar" ? b.labelAr : b.label}</span>
          <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-line/70">
            <span
              className="block h-full rounded-full bg-accent"
              style={{ width: `${Math.min(100, (b.points / 40) * 100)}%` }}
            />
          </span>
          <span className="w-8 shrink-0 text-end font-semibold tabular-nums text-ink-soft">
            {b.points > 0 ? `+${b.points}` : "0"}
          </span>
        </div>
      ))}
    </div>
  );
}

export function urgencyLabel(u: "high" | "medium" | "low", lang: "en" | "ar"): string {
  if (u === "high") return lang === "ar" ? "عالية" : "High";
  if (u === "medium") return lang === "ar" ? "متوسطة" : "Medium";
  return lang === "ar" ? "منخفضة" : "Low";
}

export function excludedReason(
  reason: "duration" | "availability" | "clash" | "declined",
  t: ReturnType<typeof useT>["t"]
): string {
  if (reason === "duration") return t("excludedDuration");
  if (reason === "availability") return t("excludedAvailability");
  if (reason === "clash") return t("excludedClash");
  return t("excludedDeclined");
}

export function treatmentShort(treatment: string, lang: "en" | "ar"): string {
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
