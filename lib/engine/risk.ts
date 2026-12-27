import type { RiskFactor, RiskLevel, RiskResult } from "./types";

// ─── No-show risk engine (deterministic, pure) ──────────────────────────────
// Operational risk indicator — NOT a statistical probability.

export interface RiskInput {
  confirmed: boolean;
  noShows: number;
  lateCancellations: number;
  bookedDaysAgo: number;
  firstVisit: boolean;
}

export function clampScore(n: number): number {
  return Math.max(0, Math.min(100, n));
}

export function scoreNoShowRisk(input: RiskInput): RiskResult {
  const factors: RiskFactor[] = [];
  let score = 10;
  factors.push({ key: "base", points: 10, active: true });

  if (input.confirmed) {
    score -= 20;
    factors.push({ key: "confirmed", points: -20, active: true });
  } else {
    score += 25;
    factors.push({ key: "notConfirmed", points: 25, active: true });
  }

  const noShowCount = Math.min(input.noShows, 2); // max +30
  if (noShowCount > 0) {
    const pts = noShowCount * 15;
    score += pts;
    factors.push({ key: "noShows", points: pts, active: true });
  }

  const lateCount = Math.min(input.lateCancellations, 2); // max +20
  if (lateCount > 0) {
    const pts = lateCount * 10;
    score += pts;
    factors.push({ key: "lateCancellations", points: pts, active: true });
  }

  if (input.bookedDaysAgo > 14) {
    score += 10;
    factors.push({ key: "bookedLongAgo", points: 10, active: true });
  }

  if (input.firstVisit) {
    score += 10;
    factors.push({ key: "firstVisit", points: 10, active: true });
  }

  const finalScore = clampScore(score);
  return {
    score: finalScore,
    level: levelFromScore(finalScore),
    factors,
  };
}

export function levelFromScore(score: number): RiskLevel {
  if (score >= 60) return "high";
  if (score >= 35) return "medium";
  return "low";
}
