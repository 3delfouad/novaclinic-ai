"use client";

import { Pause, Play, RotateCcw, Square } from "lucide-react";
import { useDemo } from "@/lib/store";
import { useT, type DictKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/primitives";

const STEP_CAPTIONS: DictKey[] = [
  "step1Caption",
  "step2Caption",
  "step3Caption",
  "step4Caption",
  "step5Caption",
  "step6Caption",
  "step7Caption",
  "step8Caption",
];

export function ScenarioControls() {
  const { t } = useT();
  const scenario = useDemo((s) => s.scenario);
  const scenarioStart = useDemo((s) => s.scenarioStart);
  const scenarioNext = useDemo((s) => s.scenarioNext);
  const scenarioPause = useDemo((s) => s.scenarioPause);
  const scenarioResume = useDemo((s) => s.scenarioResume);
  const scenarioStop = useDemo((s) => s.scenarioStop);
  const enterSandbox = useDemo((s) => s.enterSandbox);

  const active = scenario.mode === "scenario" && scenario.step > 0;
  const done = active && scenario.step >= 8 && !scenario.running;
  const captionKey = active ? STEP_CAPTIONS[Math.min(scenario.step, 8) - 1] : null;

  if (!active) {
    return (
      <div className="flex flex-wrap items-center gap-2.5">
        <Button size="lg" onClick={scenarioStart} className="shadow-[var(--shadow-pop)]">
          <Play className="h-4 w-4" />
          {t("runScenario")}
        </Button>
        <Button variant="outline" size="lg" onClick={enterSandbox}>
          {t("tryYourself")}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Progress dots */}
      <div className="flex items-center gap-1.5" aria-label={t("scenarioRunning")}>
        {STEP_CAPTIONS.map((_, i) => (
          <span
            key={i}
            className={cn(
              "h-1.5 flex-1 rounded-full transition-colors",
              i + 1 < scenario.step
                ? "bg-primary"
                : i + 1 === scenario.step
                  ? "bg-accent soft-blink"
                  : "bg-line"
            )}
          />
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-primary-soft px-2.5 py-1 text-[11px] font-bold text-primary">
          {t("step")} {scenario.step} {t("of")} 8
        </span>
        {done ? (
          <>
            <span className="text-xs font-semibold text-status-ok">{t("scenarioDone")}</span>
            <Button size="sm" variant="outline" onClick={scenarioStart}>
              <RotateCcw className="h-3.5 w-3.5" />
              {t("runScenario")}
            </Button>
            <Button size="sm" variant="ghost" onClick={scenarioStop}>
              <Square className="h-3.5 w-3.5" />
            </Button>
          </>
        ) : (
          <>
            {scenario.paused ? (
              <Button size="sm" onClick={scenarioResume}>
                {t("resume")}
              </Button>
            ) : (
              <Button size="sm" variant="outline" onClick={scenarioPause}>
                <Pause className="h-3.5 w-3.5" />
                {t("pause")}
              </Button>
            )}
            <Button size="sm" onClick={scenarioNext} disabled={scenario.step >= 8}>
              {t("nextStep")}
            </Button>
            <Button size="sm" variant="ghost" onClick={scenarioStop} title={t("resetDemo")}>
              <Square className="h-3.5 w-3.5" />
            </Button>
          </>
        )}
      </div>

      {/* Caption */}
      {captionKey ? (
        <p
          key={scenario.step}
          className="fade-in-up max-w-2xl rounded-xl border border-accent/40 bg-accent-soft px-3.5 py-2.5 text-[13px] leading-relaxed text-primary-deep"
        >
          {t(captionKey)}
        </p>
      ) : null}

      {/* Live counter strip (updates during the run) */}
      {scenario.mode === "scenario" ? <LiveStrip /> : null}
    </div>
  );
}

function LiveStrip() {
  const { t } = useT();
  const live = useDemo((s) => s.live);
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-ink-soft">
      <span>
        {t("liveMetricOffers")}: <b className="tabular-nums text-ink">{live.offersSent}</b>
      </span>
      <span>
        {t("liveMetricAccepted")}: <b className="tabular-nums text-ink">{live.offersAccepted}</b>
      </span>
      <span>
        {t("revenueRecovered")}:{" "}
        <b className="tabular-nums text-status-ok">{live.revenueRecovered.toLocaleString("en-US")} EGP</b>
      </span>
    </div>
  );
}
