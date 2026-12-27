import type { Intent, Lang } from "./engine/types";

// ─── Local keyword classifier (silent fallback for /api/interpret) ────────────
// Understands English, Egyptian Arabic and Franco-Arabic.
// Order matters: medical → negation/cancel → complaint → reschedule →
// accept → decline → confirm → question. "مش هقدر آجي" must be cancel, not confirm.

export interface ClassifyResult {
  intent: Intent;
  confidence: number;
  language: Lang;
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    // Apostrophes bind contractions: "can't" → "cant", "won't" → "wont"
    .replace(/['\u2019\u2018\u02BC`´]/g, "")
    .replace(/[؟!.,،؛:"()\-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const AR = /[\u0600-\u06FF]/;

const MEDICAL = [
  "swollen", "swelling", "bleeding", "blood", "pain", "pains", "painful",
  "hurts", "hurt", "ache", "severe", "emergency", "urgent", "fever",
  "infection", "numb", "sick", "medical advice", "medicine", "antibiotic",
  "وجع", "ألم", "الم", "منتفخ", "انتفخ", "نزيف", "دم", "طوارئ", "مستعجل",
  "حراره", "تعبان", "مريض", "مخدر", "دواء", "مضاد حيوي", "حساسيه", "بيوجع",
  "بيالم", "وجعني", "شدي", "waga", "wagaa", "alam", "nazif", "taaban",
];

const CANCEL_NEG = [
  "can't", "cannot", "can not", "won't", "wont", "cant", "cancel",
  "cancelled", "canceled", "not coming", "can't make it", "cant make it",
  "no longer", "unable", "can't come", "cant come", "won't come", "wont come",
  "مش", "معرفش", "مقدرش", "مبقدر", "مبقدرش", "لن", "هاجيش", "مايجي",
  "ملغي", "الغي", "تلغي", "ماقدرش", "نلغي", "مينفع", "هقدرش",
  "msh", "mesh", "me4", "mma2darsh", "msh ha2dar", "msh hay2dar", "msh haagy",
  "ma2darsh", "msh gay", "msh haygy",
];

const COMPLAINT = [
  "complaint", "complain", "angry", "terrible service", "bad service",
  "unacceptable", "refund", "worst", "manager",
  "شكوي", "زعلان", "خدمه وحشه", "خدمه سيئه", "اسوا", "استرجاع", "فلوسي",
  "غلط", "معجز", "مستفز",
];

const RESCHEDULE = [
  "reschedule", "another day", "change time", "change the time",
  "different time", "move my appointment", "postpone", "another date",
  "غير المعاد", "تغيير المعاد", "معاد تاني", "وقت تاني", "يوم تاني",
  "اجله", "اعذر", "بدل المعاد", "عن المعاد بتاع",
];

const ACCEPT = [
  "accept", "i'll take it", "ill take it", "take it", "book it", "yes please",
  "i want it", "agree", "count me in",
  "اقبل", "موافق", "هاخده", "احجز", "اوك موافق", "تمام اقبل", "تمام احجز",
  "ha5do", "hakhdo", "ana mawafi2", "mawafi2", "aqbel", "tamam aqbel",
  "tamam ha5do",
];

const DECLINE = [
  "decline", "no thanks", "no thank you", "pass", "not interested",
  "don't want", "dont want", "skip this one",
  "مش عايز", "مش عايزه", "لا شكرا", "مش هاقبل", "معنديش وقت",
  "msh 3ayez", "mesh 3ayez", "la shokran", "la2 shokran",
];

const CONFIRM = [
  "yes", "confirm", "confirmed", "i will come", "i'll come", "ill come",
  "be there", "i'll be there", "ill be there", "sure", "yep", "on my way",
  "okay", "ok",
  "ايوه", "اه", "تمام", "اكيد", "هاجي", "هحضر", "موكد",
  "ahwa", "tamam", "hagy", "haagy", "ha7dr", "aywa", "akid",
];

const QUESTION = [
  "what time", "when is", "how much", "price", "cost", "how long", "where",
  "which day", "can i ask", "how many",
  "كام", "بكام", "امتي", "فين", "سعر", "ماذا", "هل", "الساعه",
  "kam", "bkam", "emta", "feen", "sa3a",
];

function hasWord(text: string, word: string): boolean {
  if (AR.test(word)) return text.includes(word); // Arabic attaches affixes → substring
  if (word.includes(" ")) return text.includes(word); // phrase → substring
  if (word.length < 4) return new RegExp(`(^| )${esc(word)}( |$)`, "i").test(text);
  return new RegExp(`(^| )${esc(word)}`, "i").test(text); // Latin prefix
}

function esc(w: string): string {
  return w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function detectLang(raw: string): Lang {
  if (AR.test(raw)) return "ar";
  const norm = normalize(raw);
  const franco = ["msh", "mesh", "ha2dar", "aywa", "tamam", "ahwa", "feen", "emta", "kam", "3ayez", "3adi", "enta"];
  if (franco.some((w) => new RegExp(`(^| )${esc(w)}( |$)`, "i").test(norm))) return "ar";
  return "en";
}

export function classifyLocal(raw: string, phase?: string): ClassifyResult {
  const norm = normalize(raw);
  const lang = detectLang(raw);
  const hit = (intent: Intent, confidence: number): ClassifyResult => ({
    intent, confidence, language: lang,
  });

  // 1. Medical always wins — safety first
  if (MEDICAL.some((w) => hasWord(norm, w))) return hit("medical", 0.92);
  // 2. Negation before confirm ("مش هاقدر" contains "هاقدر")
  if (CANCEL_NEG.some((w) => hasWord(norm, w))) return hit("cancel", 0.9);
  // 3. Complaint
  if (COMPLAINT.some((w) => hasWord(norm, w))) return hit("complaint", 0.85);
  // 4. Reschedule
  if (RESCHEDULE.some((w) => hasWord(norm, w))) return hit("reschedule", 0.82);
  // 5. Decline
  if (DECLINE.some((w) => hasWord(norm, w))) return hit("decline", 0.88);
  // 6. Accept
  if (ACCEPT.some((w) => hasWord(norm, w))) return hit("accept", 0.88);
  // 7. Confirm (during an offer phase, confirmation means acceptance)
  if (CONFIRM.some((w) => hasWord(norm, w))) {
    return hit(phase === "offer" ? "accept" : "confirm", 0.86);
  }
  // 8. Question
  if (QUESTION.some((w) => hasWord(norm, w))) return hit("question", 0.75);

  return hit("unclear", 0.3);
}
