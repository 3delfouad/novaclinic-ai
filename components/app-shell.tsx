"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  Bot,
  CalendarDays,
  LayoutDashboard,
  Menu,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { useDemo } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Button } from "./ui/primitives";
import { Toasts } from "./toasts";

export function ToothLogo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex h-9 w-9 items-center justify-center rounded-xl bg-accent/25 text-accent", className)}>
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 3c-2 0-4.5-1-6.5 0S3 7 3.5 10c.4 2.4 1 4.5 1.5 7 .4 2 .8 4 2.5 4 1.8 0 1.6-4.5 4.5-4.5s2.7 4.5 4.5 4.5c1.7 0 2.1-2 2.5-4 .5-2.5 1.1-4.6 1.5-7C21 7 20 3.5 18.5 3s-4.5 0-6.5 0z" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

function navItems(t: ReturnType<typeof useT>["t"]) {
  return [
    { href: "/", label: t("navLive"), icon: Activity },
    { href: "/overview", label: t("navOverview"), icon: LayoutDashboard },
    { href: "/appointments", label: t("navAppointments"), icon: CalendarDays },
    { href: "/operations", label: t("navOperations"), icon: Bot },
    { href: "/recovery", label: t("navRecovery"), icon: RefreshCw },
    { href: "/patients", label: t("navPatients"), icon: Users },
    { href: "/reception", label: t("navReception"), icon: MessageSquare },
    { href: "/reports", label: t("navReports"), icon: BarChart3 },
  ];
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const t = useT().t;
  const lang = useDemo((s) => s.lang);
  const setLang = useDemo((s) => s.setLang);
  const reset = useDemo((s) => s.reset);
  const pathname = usePathname();
  const [drawer, setDrawer] = useState(false);
  const items = navItems(t);
  const telegram = process.env.NEXT_PUBLIC_TELEGRAM_URL;

  useEffect(() => {
    setDrawer(false);
  }, [pathname]);

  const onReset = () => {
    if (window.confirm(t("resetConfirm"))) reset();
  };

  const nav = (
    <nav className="flex flex-col gap-1 p-3">
      {items.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-white/15 text-white"
                : "text-violet-200/80 hover:bg-white/10 hover:text-white"
            )}
          >
            <item.icon className="h-[18px] w-[18px] shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-primary-deep lg:flex">
        <div className="flex items-center gap-3 px-5 py-5">
          <ToothLogo />
          <div>
            <div className="text-sm font-bold text-white">NovaClinic AI</div>
            <div className="text-[11px] text-violet-200/70">{t("clinicName")}</div>
          </div>
        </div>
        {nav}
        <div className="mt-auto p-4">
          <p className="text-[11px] leading-relaxed text-violet-200/60">
            {t("mission")}
          </p>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur">
          <div className="flex items-center gap-3 px-4 py-3 sm:px-6">
            <button
              className="rounded-lg p-2 text-ink-soft hover:bg-accent-soft lg:hidden"
              onClick={() => setDrawer((d) => !d)}
              aria-label="Menu"
            >
              {drawer ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <div className="lg:hidden">
              <ToothLogo className="h-8 w-8" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-bold text-primary-deep lg:hidden sm:block">NovaClinic AI</span>
              </div>
              <p className="hidden truncate text-xs text-ink-soft sm:block lg:hidden xl:block">
                {t("mission")}
              </p>
            </div>

            <div className="ms-auto flex items-center gap-2">
              {telegram ? (
                <a href={telegram} target="_blank" rel="noreferrer">
                  <Button variant="outline" size="sm" className="hidden sm:inline-flex" title={t("telegramNote")}>
                    <Send className="h-3.5 w-3.5" />
                    {t("tryTelegram")}
                  </Button>
                </a>
              ) : null}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setLang(lang === "en" ? "ar" : "en")}
                aria-label="Switch language"
              >
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                </svg>
                {lang === "en" ? "العربية" : "English"}
              </Button>
              <Button variant="ghost" size="sm" onClick={onReset} title={t("resetDemo")}>
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t("resetDemo")}</span>
              </Button>
            </div>
          </div>
          {telegram ? (
            <div className="px-4 pb-2 text-[11px] text-ink-faint sm:px-6 lg:hidden">
              {t("telegramNote")}
            </div>
          ) : null}
        </header>

        {/* Mobile drawer */}
        {drawer ? (
          <div className="fixed inset-x-0 top-[57px] z-30 border-b border-line bg-primary-deep shadow-[var(--shadow-pop)] lg:hidden">
            {nav}
          </div>
        ) : null}

        <main className="min-w-0 flex-1">{children}</main>

        <footer className="border-t border-line bg-white px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-ink-faint">
            <span className="inline-flex items-center gap-1">
              <Sparkles className="h-3 w-3 text-accent" />
              NovaClinic AI — {t("simulatedData")} · {t("clinicName")}
            </span>
            <span>{t("demoDataNote")}</span>
          </div>
        </footer>
      </div>

      <Toasts />
    </div>
  );
}
