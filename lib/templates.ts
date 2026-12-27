import type { Lang } from "./engine/types";

// ─── Fixed bilingual reply templates (never LLM-generated) ────────────────────
// Patient-facing replies use calm Egyptian Arabic.

export interface TemplateVars {
  name?: string;
  nameAr?: string;
  treatment?: string;
  treatmentAr?: string;
  time?: string;
  timeAr?: string;
  day?: string;
  dayAr?: string;
  price?: number;
  days?: number;
}

function fmtPrice(n: number, lang: Lang): string {
  return lang === "ar"
    ? `${n.toLocaleString("ar-EG")} جنيه`
    : `${n.toLocaleString("en-US")} EGP`;
}

const timeStr = (t: string | undefined, lang: Lang) =>
  t ?? (lang === "ar" ? "٦:٠٠ مساءً" : "6:00 PM");

export function template(
  key: TemplateKey,
  lang: Lang,
  vars: TemplateVars = {}
): string {
  const name = vars.name ?? "";
  const nameAr = vars.nameAr ?? name;
  const time = timeStr(vars.time, lang);
  const timeAr = vars.timeAr ?? time;
  const day = vars.day ?? (lang === "ar" ? "بكرة" : "tomorrow");
  const tr = lang === "ar" ? vars.treatmentAr ?? vars.treatment ?? "" : vars.treatment ?? "";
  const price = vars.price ? fmtPrice(vars.price, lang) : "";
  const en: Record<TemplateKey, string> = {
    confirmRequest: `Hi ${name}! This is Nova Dental Clinic. Reminder: your ${tr} appointment is ${day} at ${time}. Reply "Yes" to confirm, or tell us if you can't make it.`,
    confirmThanks: `Great, ${name}! Your ${tr} appointment is confirmed for ${day} at ${time}. See you then.`,
    cancelAck: `No problem, ${name} — your ${day} ${time} appointment has been cancelled. If you'd like to rebook, just let us know and our team will find you a new time.`,
    alreadyCancelled: `${name}, this appointment is already cancelled. Our team can help you rebook whenever you're ready.`,
    alreadyConfirmed: `You're all set — this appointment is already confirmed for ${time}.`,
    offer: `Good news, ${name}! A ${tr} slot just opened ${day} at ${time} (${price}). We know you've been waiting ${vars.days} days — the slot is held for you for 2 minutes. Reply "Accept" to take it, or "Decline" and we'll keep you on the list.`,
    offerBooked: `The slot is yours, ${name}! You're booked for ${tr} ${day} at ${time}. See you at the clinic.`,
    declineAck: `Thanks for letting us know, ${name}. We'll keep you on the waiting list and contact you as soon as another slot opens.`,
    offerExpired: `${name}, we couldn't hold the ${time} slot any longer, but you're still on the waiting list — we'll reach out with the next opening.`,
    noActiveOffer: `${name}, there's no slot reserved for you right now. You're on the waiting list and we'll message you as soon as something opens.`,
    medicalSafety: `Thanks for telling us, ${name}. We can't give medical advice over chat, but our clinical team will call you shortly. If you have severe pain, swelling that spreads, or bleeding that won't stop, please seek immediate care.`,
    complaintAck: `We're really sorry about this, ${name}. A member of our team will call you today to make it right. If it's urgent, please call the clinic directly.`,
    questionAppt: `${name}, your appointment is ${day} at ${time}. If you need to change it, just tell us.`,
    questionGeneric: `Thanks for your message, ${name}! A member of our team will follow up with an answer shortly.`,
    clarify: `Just to make sure I understand: would you like to confirm your appointment, cancel it, or change the time? A short reply is fine.`,
    unclearEscalate: `Thank you, ${name}. I've passed your message to our staff — someone will contact you soon.`,
    rescheduleAck: `Of course, ${name} — our team will call you to find a new time that works for you.`,
    waitlistInfo: `You're on our waiting list, ${name}. We'll message you here the moment a matching slot opens.`,
    slotTaken: `Sorry ${name}, that slot was just taken — but you're first in line for the next one.`,
  };
  const ar: Record<TemplateKey, string> = {
    confirmRequest: `أهلاً ${nameAr}! معاك عيادة نوفا لطب الأسنان. تذكير: عندك معاد ${tr} ${day} الساعة ${timeAr}. ابعتلنا "أيوة" لتأكيد المعاد، أو قولنا لو مش هتقدر تجي.`,
    confirmThanks: `تمام يا ${nameAr}! المعاد اتأكد ${day} الساعة ${timeAr}. نشوفك على خير.`,
    cancelAck: `مفيش مشكلة يا ${nameAr} — معاد ${day} الساعة ${timeAr} اتلغي. لو حابب تحجز تاني، قولنا إحنا ه ندورلك على معاد جديد.`,
    alreadyCancelled: `${nameAr}، المعاد ده متلغي خلاص. لو حابب تحجز من جديد الفريق جاهز يساعدك.`,
    alreadyConfirmed: `كله تمام — المعاد متأكد خلاص الساعة ${timeAr}.`,
    offer: `أخبار حلوة يا ${nameAr}! فضى معاد ${tr} ${day} الساعة ${timeAr} (${price}). إحنا عارفين إنك مستني من ${vars.days} يوم — المعاد محجوز ليك لمدة دقيقتين. ابعت "أقبل" عشان تحجزه، أو "مش عايز" و إحنا نفضل على القايمة.`,
    offerBooked: `المعاد بقى ليك يا ${nameAr}! محجوزلك ${tr} ${day} الساعة ${timeAr}. نشوفك في العيادة.`,
    declineAck: `شكراً إنك بلغتنا يا ${nameAr}. هفضل اسمك على قايمة الانتظار و هنكلمك أول ما يفتح معاد تاني.`,
    offerExpired: `${nameAr}، معرفناش نحتفظ بمعاد الساعة ${timeAr} أكتر من كده، بس لسه على قايمة الانتظار — هنكلمك أول ما يتوفر معاد تاني.`,
    noActiveOffer: `${nameAr}، مفيش معاد محجوز ليك دلوقتي. اسمك على قايمة الانتظار و ه نبعتلك أول ما يتوفر.`,
    medicalSafety: `شكراً إنك قولتنا يا ${nameAr}. إحنا مش بندي نصايح طبية في الرسايل، بس الفريق الطبي هيتصل بيك في أقرب وقت. لو عندك وجع شديد، أو انتفاخ بيّكبر، أو نزيف مش بيقف، لازم تروح لطبيب على طول.`,
    complaintAck: `متأسفين جداً يا ${nameAr}. واحد من الفريق هيتصل بيك النهاردة عشان نحصل الموضوع. لو الموضوع مستعجل كلمنا على تليفون العيادة.`,
    questionAppt: `${nameAr}، معادك ${day} الساعة ${timeAr}. لو عايز تغيّره قولنا بس.`,
    questionGeneric: `شكراً لرسالتك يا ${nameAr}! واحد من الفريق هيرد عليك بالرد في أقرب وقت.`,
    clarify: `عشان أتأكد إن فهمتك صح: انت عايز تأكد المعاد، ولا تلغيه، ولا تغيّر ميعاده؟ رد قصير كفاية.`,
    unclearEscalate: `شكراً يا ${nameAr}، وصلت رسالتك لفريق العيادة — حد هيتواصل معاك قريب.`,
    rescheduleAck: `أكيد يا ${nameAr} — الفريق هيتصل بيك يظبطلك معاد جديد يناسبك.`,
    waitlistInfo: `انت على قايمة الانتظار يا ${nameAr}. هنبعتلك هنا أول ما يتوفر معاد مناسب.`,
    slotTaken: `متأسفين يا ${nameAr}، المعاد ده اتحجز قبل كده — بس انت الأول في الطابور للمعاد الجاي.`,
  };
  return (lang === "ar" ? ar : en)[key];
}

export type TemplateKey =
  | "confirmRequest"
  | "confirmThanks"
  | "cancelAck"
  | "alreadyCancelled"
  | "alreadyConfirmed"
  | "offer"
  | "offerBooked"
  | "declineAck"
  | "offerExpired"
  | "noActiveOffer"
  | "medicalSafety"
  | "complaintAck"
  | "questionAppt"
  | "questionGeneric"
  | "clarify"
  | "unclearEscalate"
  | "rescheduleAck"
  | "waitlistInfo"
  | "slotTaken";
