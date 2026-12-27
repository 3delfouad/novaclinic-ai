"use client";

import { CalendarClock, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useDemo } from "@/lib/store";
import { useT, fmtTime } from "@/lib/i18n";
import { Badge, Card, CardHeader, CardSub, CardTitle } from "@/components/ui/primitives";
import { WaitlistPanel, HoldCountdown } from "@/components/live/waitlist-panel";
import { ActivityFeed } from "@/components/live/activity-feed";
import { cn } from "@/lib/utils";

export default function RecoveryPage() {
  const { lang, t, tf } = useT();
  const recovery = useDemo((s) => s.recovery);

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-6 sm:px-6 lg:py-8">
      <header className="mb-5">
        <h1 className="text-2xl font-bold text-primary-deep sm:text-3xl">{t("recoveryTitle")}</h1>
        <p className="mt-1 text-sm text-ink-soft">{t("recoverySub")}</p>
      </header>

      {!recovery ? (
        <Card className="py-12 text-center">
          <RefreshCw className="mx-auto h-8 w-8 text-ink-faint" />
          <p className="mx-auto mt-3 max-w-md px-6 text-sm leading-relaxed text-ink-soft">{t("noOpenSlots")}</p>
          <Link
            href="/"
            className="mt-4 inline-block rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-violet-800"
          >
            {t("runScenario")}
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          {/* Slot status */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-primary" />
                {t("outcome")}
              </CardTitle>
            </CardHeader>
            <div className="space-y-3 px-4 pb-4 sm:px-5">
              <div
                className={cn(
                  "flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border-2 px-4 py-3",
                  recovery.status === "booked" && "border-status-ok bg-status-ok-soft",
                  recovery.status === "held" && "border-accent bg-accent-soft",
                  recovery.status === "open" && "border-slot-open-border bg-slot-open",
                  recovery.status === "manual" && "border-status-warn bg-status-warn-soft"
                )}
              >
                <span className="text-sm font-bold tabular-nums text-primary-deep">{fmtTime(lang, recovery.start)}</span>
                <span className="text-xs text-ink-soft">{recovery.durationMin} min</span>
                <span className="ms-auto">
                  <Badge
                    tone={
                      recovery.status === "booked"
                        ? "ok"
                        : recovery.status === "held"
                          ? "accent"
                          : recovery.status === "manual"
                            ? "medium"
                            : "open"
                    }
                  >
                    {recovery.status === "booked"
                      ? t("slotBooked")
                      : recovery.status === "held"
                        ? t("slotHeld")
                        : recovery.status === "manual"
                          ? t("slotManual")
                          : t("slotOpen")}
                  </Badge>
                </span>
              </div>

              {recovery.status === "held" ? <HoldCountdown /> : null}

              {recovery.bookedBy ? (
                <div className="rounded-xl border border-status-ok/40 bg-status-ok-soft/50 px-4 py-3 text-[13px]">
                  <p className="font-bold text-status-ok">
                    {tf("slotFilled", { name: lang === "ar" ? recovery.bookedBy.nameAr : recovery.bookedBy.name })}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-soft">
                    {recovery.bookedBy.price.toLocaleString(lang === "ar" ? "ar-EG" : "en-US")} EGP ·{" "}
                    {t("revenueRecovered")}
                  </p>
                </div>
              ) : null}

              {/* Attempt trail */}
              <div className="rounded-xl bg-canvas px-4 py-3 text-xs text-ink-soft">
                <p>
                  {t("liveMetricOffers")}: <b className="text-ink">{recovery.offeredTo.length}</b> ·{" "}
                  {t("simulatedData")}
                </p>
                <p className="mt-1">{t("noDoubleBooking")}</p>
              </div>
            </div>
          </Card>

          {/* Candidates + activity */}
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>{t("candidates")}</CardTitle>
                <CardSub>{t("scoreBreakdown")}</CardSub>
              </CardHeader>
              <div className="px-4 pb-4 sm:px-5">
                <WaitlistPanel detailed />
              </div>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>{t("agentActivity")}</CardTitle>
              </CardHeader>
              <div className="px-4 pb-4 sm:px-5">
                <ActivityFeed limit={8} />
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
