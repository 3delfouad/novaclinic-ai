"use client";

import React from "react";
import { cn } from "@/lib/utils";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "outline" | "ghost" | "danger" | "success" | "deep";
  size?: "sm" | "md" | "lg";
};

export function Button({ className, variant = "primary", size = "md", ...props }: ButtonProps) {
  return (
    <button
      {...props}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        "disabled:opacity-50 disabled:pointer-events-none",
        size === "sm" && "h-8 px-3 text-xs",
        size === "md" && "h-10 px-4 text-sm",
        size === "lg" && "h-12 px-6 text-base",
        variant === "primary" && "bg-primary text-white hover:bg-violet-800",
        variant === "deep" && "bg-primary-deep text-white hover:bg-violet-800",
        variant === "outline" && "border border-line bg-white text-ink hover:bg-accent-soft",
        variant === "ghost" && "text-ink-soft hover:bg-accent-soft",
        variant === "danger" && "bg-status-danger text-white hover:bg-red-700",
        variant === "success" && "bg-status-ok text-white hover:bg-emerald-700",
        className
      )}
    />
  );
}

export function Card({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...props}
      className={cn("rounded-2xl border border-line bg-surface shadow-[var(--shadow-card)]", className)}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("px-4 pt-4 pb-2 sm:px-5", className)}>{children}</div>;
}

export function CardTitle({ className, children }: { className?: string; children: React.ReactNode }) {
  return <h3 className={cn("text-sm font-semibold text-ink", className)}>{children}</h3>;
}

export function CardSub({ className, children }: { className?: string; children: React.ReactNode }) {
  return <p className={cn("mt-0.5 text-xs text-ink-soft", className)}>{children}</p>;
}

export function Badge({
  className,
  tone = "default",
  children,
}: {
  className?: string;
  tone?: "default" | "high" | "medium" | "low" | "ok" | "accent" | "open";
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap",
        tone === "default" && "bg-primary-soft text-primary",
        tone === "high" && "bg-status-danger-soft text-status-danger",
        tone === "medium" && "bg-status-warn-soft text-status-warn",
        tone === "low" && "bg-status-ok-soft text-status-ok",
        tone === "ok" && "bg-status-ok-soft text-status-ok",
        tone === "accent" && "bg-accent-soft text-primary-deep",
        tone === "open" && "bg-slot-open text-status-warn border border-slot-open-border",
        className
      )}
    >
      {children}
    </span>
  );
}
