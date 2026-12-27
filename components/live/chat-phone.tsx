"use client";

import { useEffect, useRef, useState } from "react";
import { Phone, Send, ShieldAlert } from "lucide-react";
import { useDemo } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { ChatMessage, Intent, QuickReply } from "@/lib/engine/types";

const DEMO_CHIPS: { key: "chipCancel" | "chipSwollen" | "chipTime" | "chipFranco" | "chipUnclear"; textKey: "chipCancelText" | "chipSwollenText" | "chipTimeText" | "chipFrancoText" | "chipUnclearText" }[] = [
  { key: "chipCancel", textKey: "chipCancelText" },
  { key: "chipSwollen", textKey: "chipSwollenText" },
  { key: "chipTime", textKey: "chipTimeText" },
  { key: "chipFranco", textKey: "chipFrancoText" },
  { key: "chipUnclear", textKey: "chipUnclearText" },
];

export function ChatPhone({
  patientId,
  name,
  role,
  tabKey,
}: {
  patientId: string;
  name: string;
  role: string;
  tabKey: "ahmed" | "mohamed";
}) {
  const { lang, t, tf, dir } = useT();
  const chats = useDemo((s) => s.chats[patientId] ?? EMPTY);
  const send = useDemo((s) => s.sendPatientText);
  const scenario = useDemo((s) => s.scenario);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const lastCount = useRef(0);

  useEffect(() => {
    const el = scroller.current;
    if (el && chats.length !== lastCount.current) {
      lastCount.current = chats.length;
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [chats.length]);

  const locked = scenario.running && scenario.mode === "scenario";

  const doSend = async (raw: string, intent?: Intent) => {
    const value = raw.trim();
    if (!value || sending || locked) return;
    setSending(true);
    setText("");
    try {
      await send(patientId, value, intent);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-[1.6rem] border-[6px] border-primary-deep bg-white shadow-[var(--shadow-pop)]">
      {/* phone header */}
      <div className="flex items-center gap-2.5 bg-primary-deep px-4 py-3 text-white">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-sm font-bold">
          {lang === "ar" ? name.slice(0, 2) : name[0]}
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold">{name}</div>
          <div className="truncate text-[11px] text-violet-200/80">{role}</div>
        </div>
        <Phone className="h-4 w-4 text-violet-200/70" />
      </div>

      {/* messages */}
      <div ref={scroller} className="min-h-0 flex-1 space-y-2.5 overflow-y-auto bg-canvas px-3 py-3.5">
        {chats.length === 0 ? (
          <p className="mt-8 text-center text-xs leading-relaxed text-ink-faint">
            {t("demoDataNote")}
          </p>
        ) : null}
        {chats.map((m) => (
          <ChatBubble key={m.id} m={m} onQuickReply={doSend} locked={locked} />
        ))}
        {sending && !locked ? (
          <div className="flex justify-start">
            <div className="flex items-center gap-1 rounded-2xl rounded-es-md border border-accent/40 bg-accent-soft px-3.5 py-2.5" aria-label={t("typing")}>
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-accent" />
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-accent" />
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-accent" />
            </div>
          </div>
        ) : null}
      </div>

      {/* input area */}
      <div className="border-t border-line bg-white px-3 pb-3 pt-2.5">
        <p className="mb-2 flex items-center gap-1 text-[10px] leading-tight text-ink-faint">
          <ShieldAlert className="h-3 w-3 shrink-0" />
          {t("demoDataNote")}
        </p>
        {locked ? (
          <p className="rounded-lg bg-accent-soft px-3 py-2 text-center text-[11px] text-primary">
            {t("scenarioRunning")} — {t("tryYourself")} ↓
          </p>
        ) : (
          <>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {DEMO_CHIPS.map((c) => (
                <button
                  key={c.key}
                  disabled={sending}
                  onClick={() => doSend(t(c.textKey as never))}
                  className="rounded-full border border-line bg-accent-soft px-2.5 py-1 text-[11px] font-medium text-primary-deep transition-colors hover:border-accent disabled:opacity-50"
                >
                  {t(c.key as never)}
                </button>
              ))}
            </div>
            <form
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void doSend(text);
              }}
            >
              <input
                value={text}
                maxLength={300}
                disabled={sending}
                onChange={(e) => setText(e.target.value)}
                placeholder={tf("typePlaceholder", { name })}
                aria-label={tf("actAs", { name })}
                className="min-w-0 flex-1 rounded-full border border-line bg-white px-3.5 py-2 text-sm outline-none placeholder:text-ink-faint focus:border-accent disabled:opacity-60"
                dir={dir}
              />
              <button
                type="submit"
                disabled={sending || !text.trim()}
                aria-label={t("send")}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-white transition-colors hover:bg-violet-800 disabled:opacity-40"
              >
                <Send className="h-4 w-4 rtl:-scale-x-100" />
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

const EMPTY: ChatMessage[] = [];

function ChatBubble({
  m,
  onQuickReply,
  locked,
}: {
  m: ChatMessage;
  onQuickReply: (text: string, intent: Intent) => void;
  locked: boolean;
}) {
  const { lang } = useT();
  const isPatient = m.side === "patient";
  const body = lang === "ar" && m.textAr ? m.textAr : m.text;

  return (
    <div className={cn("flex", isPatient ? "justify-end" : "justify-start")}>
      <div className={cn("max-w-[85%]", isPatient && "items-end")}>
        <div
          className={cn(
            "fade-in-up whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-[13px] leading-relaxed",
            isPatient
              ? "rounded-ee-md bg-primary text-white"
              : "rounded-es-md border border-accent/40 bg-accent-soft text-primary-deep"
          )}
        >
          {body}
        </div>
        {m.quickReplies && m.quickReplies.length > 0 && !locked ? (
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {m.quickReplies.map((q) => (
              <QuickReplyChip key={q.intent + q.label} q={q} onQuickReply={onQuickReply} />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function QuickReplyChip({
  q,
  onQuickReply,
}: {
  q: QuickReply;
  onQuickReply: (text: string, intent: Intent) => void;
}) {
  const { lang } = useT();
  const [used, setUsed] = useState(false);
  const label = lang === "ar" ? q.labelAr : q.label;
  return (
    <button
      disabled={used}
      onClick={() => {
        setUsed(true);
        onQuickReply(q.text, q.intent);
      }}
      className={cn(
        "rounded-full border px-3 py-1 text-[12px] font-semibold transition-colors",
        used
          ? "border-line bg-line/40 text-ink-faint"
          : "border-primary/40 bg-white text-primary hover:bg-primary-soft"
      )}
    >
      {label}
    </button>
  );
}
