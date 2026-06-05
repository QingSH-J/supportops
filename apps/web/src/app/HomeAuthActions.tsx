"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

import { readToken } from "@/lib/api";

function subscribeToAuthStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("focus", callback);

  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("focus", callback);
  };
}

function getAuthSnapshot() {
  return Boolean(readToken());
}

function getServerAuthSnapshot() {
  return false;
}

export function HomeAuthActions({ variant = "nav" }: { variant?: "nav" | "hero" }) {
  const isAuthenticated = useSyncExternalStore(
    subscribeToAuthStorage,
    getAuthSnapshot,
    getServerAuthSnapshot,
  );

  const primaryClass =
    variant === "hero"
      ? "rounded-sm bg-[var(--foreground)] px-5 py-3 text-center text-sm font-medium text-[var(--background)] transition hover:bg-[var(--accent)]"
      : "rounded-sm bg-[var(--foreground)] px-4 py-2 text-[var(--background)] transition hover:bg-[var(--accent)]";

  if (isAuthenticated) {
    return (
      <div className={variant === "hero" ? "flex flex-col gap-3 sm:flex-row" : "flex items-center gap-3 text-sm"}>
        <span className="hidden text-[var(--ink-soft)] sm:inline">
          Signed in
        </span>
        <Link href="/dashboard" className={primaryClass}>
          Open workspace
        </Link>
      </div>
    );
  }

  return (
    <div className={variant === "hero" ? "flex flex-col gap-3 sm:flex-row" : "flex items-center gap-3 text-sm"}>
      <Link
        href="/login"
        className={
          variant === "hero"
            ? "rounded-sm border border-[var(--line)] px-5 py-3 text-center text-sm font-medium transition hover:border-[var(--foreground)]"
            : "hidden text-[var(--ink-soft)] transition hover:text-[var(--foreground)] sm:inline"
        }
      >
        {variant === "hero" ? "Log in to workspace" : "Log in"}
      </Link>
      <Link
        href="/register"
        className={primaryClass}
      >
        {variant === "hero" ? "Create account" : "Start"}
      </Link>
    </div>
  );
}
