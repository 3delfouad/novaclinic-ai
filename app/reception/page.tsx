"use client";

import { MessageCircle, UserRound } from "lucide-react";
import { useDemo } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/primitives";
import type { ChatMessage } from "@/lib/engine/types";

const KNOWN_NAMES: Record<string, { en: string; ar: string; sub: { en: string; ar: string } }> = {
  "p-ahmed": { en: "Ahmed Hassan", ar: "أحمد حسن", sub: { en: "Patient · filling tomorrow 6:00 PM", ar: "مريض · حشو بكرة ٦:٠٠ م" } },
  "p-mohamed": { en: "Mohamed Sherif", ar: "محمد شريف", sub: { en: "Patient · on waitlist", ar: "مريض · على قايمة الانتظار" } },
};

export default function ReceptionPage() {
  const { lang, t } = useT();
  const chats = useDemo((s) => s.chats);

  const conversations = Object.entries(chats).filter(([, msgs]) => msgs.length > 0);

  return (
    <div className="mx-auto max-w-[900px] px-4 py-6 sm:px-6 lg:py-8">
      <header className="mb-5">
        <h1 className="text-2xl font-bold text-primary-deep sm:text-3xl">{t("receptionTitle")}</h1>
        <p className="mt-1 text-sm text-ink-soft">{t("receptionSub")}</p>
      </header>

      {conversations.length === 0 ? (
        <Card className="py-12 text-center">
          <MessageCircle className="mx-auto h-8 w-8 text-ink-faint" />
          <p className="mx-auto mt-3 max-w-md px-6 text-sm leading-relaxed text-ink-soft">{t("noConversations")}</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {conversations.map(([patientId, msgs]) => {
            const meta = KNOWN_NAMES[patientId];
            const name = meta ? (lang === "ar" ? meta.ar : meta.en) : patientId;
            const sub = meta ? (lang === "ar" ? meta.sub.ar : meta.sub.en) : "";
            return (
              <Card key={patientId} className="overflow-hidden">
                <div className="flex items-center gap-3 border-b border-line bg-canvas px-4 py-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                    <UserRound className="h-4.5 w-4.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold text-ink">{name}</div>
                    <div className="truncate text-[11px] text-ink-faint">{sub}</div>
                  </div>
                  <span className="shrink-0 rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-primary">
                    {msgs.length} {t("messages")}
                  </span>
                </div>
                <div className="space-y-2.5 bg-canvas px-4 py-4">
                  {msgs.map((m) => (
                    <TranscriptRow key={m.id} m={m} lang={lang} />
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function TranscriptRow({ m, lang }: { m: ChatMessage; lang: "en" | "ar" }) {
  const isPatient = m.side === "patient";
  const body = lang === "ar" && m.textAr ? m.textAr : m.text;
  return (
    <div className={cn("flex", isPatient ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-[13px] leading-relaxed",
          isPatient
            ? "rounded-ee-md bg-primary text-white"
            : "rounded-es-md border border-accent/40 bg-accent-soft text-primary-deep"
        )}
      >
        {body}
      </div>
    </div>
  );
}
