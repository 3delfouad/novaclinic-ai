"use client";

import { useEffect } from "react";
import { useDemo } from "@/lib/store";
import { useT } from "@/lib/i18n";

export function Toasts() {
  const { lang, t } = useT();
  const toasts = useDemo((s) => s.toasts);
  const dismiss = useDemo((s) => s.dismissToast);
  const activeTab = useDemo((s) => s.activeTab);

  useEffect(() => {
    const timer = setTimeout(() => {
      const now = Date.now();
      for (const item of toasts) {
        if (now - item.time > 4500) dismiss(item.id);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [toasts, dismiss]);

  const live = toasts.filter((x) => Date.now() - x.time <= 4500);
  if (live.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed bottom-4 start-1/2 z-[60] flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 flex-col gap-2 rtl:translate-x-1/2"
      role="status"
      aria-live="polite"
    >
      {live.slice(-3).map((item) => (
        <div
          key={item.id}
          className="fade-in-up pointer-events-auto flex items-start gap-2 rounded-xl border border-line bg-primary-deep px-3.5 py-2.5 text-xs leading-snug text-white shadow-[var(--shadow-pop)]"
        >
          <span className="mt-0.5 text-accent">◆</span>
          <span className="min-w-0 flex-1">{lang === "ar" ? item.textAr : item.text}</span>
          <button
            onClick={() => dismiss(item.id)}
            className="shrink-0 text-violet-200/70 hover:text-white"
            aria-label="Dismiss"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
