"use client";

import { useEffect, useState } from "react";
import { LangProvider } from "@/lib/i18n";
import { useDemo } from "@/lib/store";
import { AppShell } from "./app-shell";

export function Providers({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const hydrated = useDemo((s) => s.hydrated);

  useEffect(() => {
    setMounted(true);
    // If there was nothing to rehydrate (fresh visitor), mark ready after first paint
    const t = setTimeout(() => useDemo.getState().setHydrated(true), 60);
    return () => clearTimeout(t);
  }, []);

  if (!mounted || !hydrated) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-canvas" dir="ltr">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-deep text-white">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 3c-2 0-4.5-1-6.5 0S3 7 3.5 10c.4 2.4 1 4.5 1.5 7 .4 2 .8 4 2.5 4 1.8 0 1.6-4.5 4.5-4.5s2.7 4.5 4.5 4.5c1.7 0 2.1-2 2.5-4 .5-2.5 1.1-4.6 1.5-7C21 7 20 3.5 18.5 3s-4.5 0-6.5 0z" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <p className="text-sm font-medium text-ink-soft">Preparing your demo clinic…</p>
        <p className="text-xs text-ink-faint">جارٍ تحضير عيادة العرض…</p>
      </div>
    );
  }

  return (
    <LangProvider>
      <AppShell>{children}</AppShell>
    </LangProvider>
  );
}
