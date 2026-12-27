import type {
  Urgency,
  WaitlistCandidate,
  WaitlistEntry,
  WaitlistExcluded,
  WaitlistResult,
  WaitlistScoreItem,
} from "./types";

// ─── Waitlist ranking engine (deterministic, pure) ───────────────────────────
// Gemini never decides who gets a slot. This pure function does.

export interface SlotInfo {
  slotId: string;
  start: string; // ISO datetime
  durationMin: number;
}

export interface ClashChecker {
  /** Does this patient have another appointment overlapping [start, start+durationMin)? */
  (patientId: string, start: string, durationMin: number): boolean;
}

const URGENCY_POINTS: Record<Urgency, number> = { high: 40, medium: 25, low: 10 };

function overlaps(aStart: string, aMin: number, bStart: string, bMin: number): boolean {
  const a = new Date(aStart).getTime();
  const b = new Date(bStart).getTime();
  return a < b + bMin * 60_000 && b < a + aMin * 60_000;
}

export function hardFilter(
  entries: WaitlistEntry[],
  slot: SlotInfo,
  hasClash: ClashChecker
): { passing: WaitlistEntry[]; excluded: WaitlistExcluded[] } {
  const passing: WaitlistEntry[] = [];
  const excluded: WaitlistExcluded[] = [];
  const slotStart = new Date(slot.start).getTime();

  for (const entry of entries) {
    // 1. Available at that time
    if (new Date(entry.availableAt).getTime() > slotStart) {
      excluded.push({ entry, reason: "availability" });
      continue;
    }
    // 2. Treatment duration must fit the slot
    if (entry.treatmentDurationMin > slot.durationMin) {
      excluded.push({ entry, reason: "duration" });
      continue;
    }
    // 3. No clashing appointment
    if (hasClash(entry.patientId, slot.start, slot.durationMin)) {
      excluded.push({ entry, reason: "clash" });
      continue;
    }
    // 4. Has not already declined this exact slot
    if (entry.declinedSlots.includes(slot.slotId)) {
      excluded.push({ entry, reason: "declined" });
      continue;
    }
    passing.push(entry);
  }
  return { passing, excluded };
}

export function scoreEntry(entry: WaitlistEntry): WaitlistCandidate {
  const breakdown: WaitlistScoreItem[] = [];

  const urgencyPts = URGENCY_POINTS[entry.urgency];
  breakdown.push({
    key: "urgency",
    points: urgencyPts,
    label: `Urgency: ${entry.urgency}`,
    labelAr: `درجة الاستعجال: ${entry.urgency === "high" ? "عالية" : entry.urgency === "medium" ? "متوسطة" : "منخفضة"}`,
  });

  const waitingPts = Math.round((Math.min(entry.daysWaiting, 30) / 30) * 25);
  breakdown.push({
    key: "daysWaiting",
    points: waitingPts,
    label: `Waiting ${Math.min(entry.daysWaiting, 30)} days`,
    labelAr: `في الانتظار ${Math.min(entry.daysWaiting, 30)} يوم`,
  });

  const reliabilityPts = Math.max(0, 25 - 10 * entry.noShows);
  breakdown.push({
    key: "reliability",
    points: reliabilityPts,
    label: `Reliability (${entry.noShows} past no-show${entry.noShows === 1 ? "" : "s"})`,
    labelAr: `الالتزام (${entry.noShows} غياب سابق)`,
  });

  const fastPts = entry.fastResponder ? 10 : 0;
  breakdown.push({
    key: "fastResponder",
    points: fastPts,
    label: entry.fastResponder ? "Fast responder" : "Not a fast responder",
    labelAr: entry.fastResponder ? "يرد بسرعة" : "لا يرد بسرعة",
  });

  const score = urgencyPts + waitingPts + reliabilityPts + fastPts;
  return { entry, score, breakdown };
}

export function rankWaitlist(
  entries: WaitlistEntry[],
  slot: SlotInfo,
  hasClash: ClashChecker
): WaitlistResult {
  const { passing, excluded } = hardFilter(entries, slot, hasClash);
  const ranked = passing
    .map(scoreEntry)
    .sort((a, b) => b.score - a.score || a.entry.name.localeCompare(b.entry.name));
  return { ranked, excluded };
}

export { overlaps };