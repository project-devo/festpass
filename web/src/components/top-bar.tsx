"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "motion/react";
import { useSession } from "@/components/session";
import { useTheme } from "@/components/theme";
import { Logo, MoonIcon, SunIcon } from "@/components/icons";
import { buttonClass } from "@/components/ui";

const roleBadge = {
  student: { label: "Student", className: "border-accent/30 bg-accent-soft text-accent" },
  organiser: { label: "Organiser", className: "border-warn/30 bg-warn-soft text-warn" },
  volunteer: { label: "Volunteer", className: "border-signal/35 bg-signal-soft text-signal-text" },
} as const;

export function TopBar() {
  const { session, loading, logout } = useSession();
  const { theme, toggleTheme } = useTheme();
  const pathname = usePathname();
  const router = useRouter();

  // Each role only sees the links it can use
  const links = [
    { href: "/events", label: "Events", show: true },
    { href: "/tickets", label: "My tickets", show: session?.role === "student" },
    { href: "/events/new", label: "Create event", show: session?.role === "organiser" },
    { href: "/scan", label: "Scan tickets", show: session?.role === "volunteer" },
  ].filter((link) => link.show);

  // "Events" stays highlighted on an event's own page, but not on "Create event"
  const isActive = (href: string) =>
    pathname === href || (href === "/events" && pathname.startsWith("/events/") && pathname !== "/events/new");

  async function handleLogout() {
    await logout();
    router.push("/login");
  }

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link href="/" className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-fg">
          <Logo className="size-8" />
          FestPass
        </Link>

        <nav className="order-last -mx-1 flex w-full gap-1 overflow-x-auto text-sm sm:order-none sm:w-auto" aria-label="Main">
          {links.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`relative whitespace-nowrap rounded-lg px-3.5 py-1.5 font-medium transition-colors ${
                  active ? "text-fg" : "text-fg-muted hover:text-fg"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="topbar-active-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-lg border border-line-strong bg-surface"
                  />
                )}
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2 text-sm">
          {/* Dual-theme switch: Midnight Dark <-> Editorial Light */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to Editorial Light theme" : "Switch to Midnight Dark theme"}
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="inline-flex size-9 cursor-pointer items-center justify-center rounded-xl border border-line bg-surface text-fg-muted transition hover:border-line-strong hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <motion.span
              key={theme}
              initial={{ rotate: -35, scale: 0.7, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 360, damping: 24 }}
              className="inline-flex"
            >
              {theme === "dark" ? <SunIcon className="size-4" /> : <MoonIcon className="size-4" />}
            </motion.span>
          </button>

          {loading ? null : session ? (
            <>
              <span
                className={`rounded-full border px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wide ${
                  roleBadge[session.role].className
                }`}
              >
                {roleBadge[session.role].label}
              </span>
              <button onClick={() => void handleLogout()} className={buttonClass("ghost", "px-3 py-1.5")}>
                Log out
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className={buttonClass("ghost", "px-3 py-1.5")}>
                Log in
              </Link>
              <Link href="/register" className={buttonClass("primary", "px-3.5 py-1.5")}>
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
