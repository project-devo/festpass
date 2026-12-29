"use client";

import Link from "next/link";
import { buttonClass } from "@/components/ui";

// Shown for any URL that has no page, e.g. /nope
export default function NotFound() {
  return (
    <main className="mx-auto max-w-md px-4 py-24 text-center">
      <p className="font-mono text-sm font-semibold uppercase tracking-[0.2em] text-accent">Error 404</p>
      <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-fg">Page not found</h1>
      <p className="mt-2 text-sm text-fg-muted">The page you were looking for doesn&apos;t exist.</p>
      <Link href="/events" className={buttonClass("primary", "mt-8")}>
        Back to events
      </Link>
    </main>
  );
}
