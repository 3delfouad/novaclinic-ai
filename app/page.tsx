"use client";

import { CalendarClock, ClipboardList, ShieldCheck, UserRound } from "lucide-react";
import { useDemo, computeRisk } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Card, CardHeader, CardSub, CardTitle } from "@/components/ui/primitives";
import { ChatPhone } from "@/components/live/chat-phone";
import { SchedulePanel } from "@/components/live/schedule-panel";
import { ScenarioControls } from "@/components/live/scenario-controls";
import { WaitlistPanel } from "@/components/live/waitlist-panel";
import { ActivityFeed } from "@/components/live/activity-feed";
import { RiskPanel } from "@/components/live/risk-panel";
import { AHMED_ID, MOHAMED_ID, MAIN_SLOT_ID } from "@/lib/engine/seed";

type Tab = "clinic" | "ahmed" | "mohamed";

export default function LiveDemoPage() {
  const { lang, t } = useT();
  const appointments = useDemo((s) => s.appointments);
  const activeTab = useDemo((s) => s.activeTab);
  const setActiveTab = useDemo((s) => s.setActiveTab);
  const unread = useDemo((s) => s.unread);
  const riskRevealed = useDemo((s) => s.riskRevealed);

  const tab: Tab = activeTab === "ahmed" || activeTab === "mohamed" ? activeTab : "clinic";
  const ahmedApt = appointments.find((a) => a.id === MAIN_SLOT_ID);
  const ahmedName = lang === "ar" ? "أحمد حسن" : "Ahmed Hassan";
  const mohamedName = lang === "ar" ? "محمد شريف" : "Mohamed Sherif";

  const clinicBoard = (
    <div className="min-w-0 space-y-4">
      {/* Ahmed's risk panel — appears when the Protection Agent scores it */}
      {riskRevealed && ahmedApt && ahmedApt.status !== "cancelled" ? (
        <Card className="border-status-danger/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-status-danger" />
              {t("agentProtection")}
            </CardTitle>
          </CardHeader>
          <div className="px-4 pb-4 sm:px-5">
            <RiskPanel risk={computeRisk(ahmedApt)} />
          </div>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-primary" />
            {t("clinicBoard")}
          </CardTitle>
        </CardHeader>
        <div className="px-4 pb-4 sm:px-5">
          <SchedulePanel />
        </div>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-primary" />
            {t("waitlistPanel")}
          </CardTitle>
          <CardSub>{t("riskDisclaimer")}</CardSub>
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
          <ActivityFeed limit={6} />
        </div>
      </Card>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 lg:py-8">
      {/* Headline + scenario controls */}
      <section className="mb-6">
        <h1 className="max-w-2xl text-2xl font-bold leading-tight text-primary-deep sm:text-3xl">
          {t("liveHeadline")}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">{t("liveSub")}</p>
        <div className="mt-4">
          <ScenarioControls />
        </div>

        {/* Trust strip */}
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-[11px] text-ink-faint">
          <span className="font-semibold text-primary">{t("whyThisMatters")}:</span>
          <span>✓ {t("noDoubleBooking")}</span>
          <span>✓ {t("escDesc")}</span>
          <span>✓ {t("riskDisclaimer")}</span>
        </div>
      </section>

      {/* ── Desktop (lg+): two phones + clinic board in one row ── */}
      <div className="hidden gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="min-w-0">
          <div className="h-[620px]">
            <ChatPhone patientId={AHMED_ID} name={ahmedName} role={t("ahmedRole")} tabKey="ahmed" />
          </div>
        </div>
        <div className="min-w-0">
          <div className="h-[620px]">
            <ChatPhone patientId={MOHAMED_ID} name={mohamedName} role={t("mohamedRole")} tabKey="mohamed" />
          </div>
        </div>
        {clinicBoard}
      </div>

      {/* ── Tablet portrait / small laptop: phones row then board ── */}
      <div className="hidden gap-4 md:grid lg:hidden">
        <div className="grid grid-cols-2 gap-4">
          <div className="h-[520px] min-w-0">
            <ChatPhone patientId={AHMED_ID} name={ahmedName} role={t("ahmedRole")} tabKey="ahmed" />
          </div>
          <div className="h-[520px] min-w-0">
            <ChatPhone patientId={MOHAMED_ID} name={mohamedName} role={t("mohamedRole")} tabKey="mohamed" />
          </div>
        </div>
        {clinicBoard}
      </div>

      {/* ── Mobile: three tabs with unread badges ── */}
      <div className="md:hidden">
        <MobileTabs tab={tab} onTab={setActiveTab} unread={unread} />
        <div className="mt-4">
          {tab === "clinic" ? clinicBoard : null}
          {tab === "ahmed" ? (
            <div className="h-[68vh] min-h-[460px]">
              <ChatPhone patientId={AHMED_ID} name={ahmedName} role={t("ahmedRole")} tabKey="ahmed" />
            </div>
          ) : null}
          {tab === "mohamed" ? (
            <div className="h-[68vh] min-h-[460px]">
              <ChatPhone patientId={MOHAMED_ID} name={mohamedName} role={t("mohamedRole")} tabKey="mohamed" />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function MobileTabs({
  tab,
  onTab,
  unread,
}: {
  tab: Tab;
  onTab: (t: Tab) => void;
  unread: Record<string, number>;
}) {
  const { t } = useT();
  const tabs: { key: Tab; label: string }[] = [
    { key: "clinic", label: t("tabClinic") },
    { key: "ahmed", label: t("tabAhmed") },
    { key: "mohamed", label: t("tabMohamed") },
  ];
  return (
    <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-line bg-white p-1.5 shadow-[var(--shadow-card)]">
      {tabs.map((x) => {
        const active = tab === x.key;
        const badge = unread[x.key] ?? 0;
        return (
          <button
            key={x.key}
            onClick={() => onTab(x.key)}
            className={cn(
              "relative flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-[13px] font-semibold transition-colors",
              active ? "bg-primary text-white" : "text-ink-soft hover:bg-accent-soft"
            )}
          >
            <span className="truncate">{x.label}</span>
            {badge > 0 && !active ? (
              <span className="absolute end-1.5 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-status-danger px-1 text-[10px] font-bold text-white">
                {badge > 9 ? "9+" : badge}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
