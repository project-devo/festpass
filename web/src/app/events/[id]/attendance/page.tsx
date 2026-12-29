"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import { api, ApiError, type Attendance } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { useSession } from "@/components/session";
import { ArrowLeftIcon, ChartIcon, SearchIcon, XIcon } from "@/components/icons";
import { Button, Card, Notice, PageState } from "@/components/ui";

const REFRESH_MS = 5000;

// e.g. "7:42:10 pm", shown next to each check-in and for "Updated at"
const timeOnly = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", second: "2-digit" });

type AttendeeFilter = "all" | "checkedIn" | "pending";

const ATTENDEE_FILTERS: { key: AttendeeFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "checkedIn", label: "Checked in" },
  { key: "pending", label: "Not yet" },
];

export default function AttendancePage() {
  const { id } = useParams<{ id: string }>();
  const { session, loading: sessionLoading } = useSession();
  const [data, setData] = useState<Attendance | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stale, setStale] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<AttendeeFilter>("all");

  const isOrganiser = session?.role === "organiser";

  const load = useCallback(async () => {
    try {
      const fresh = await api.getAttendance(id);
      setData(fresh);
      setError(null);
      setStale(false);
      setUpdatedAt(new Date());
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong";
      // A 403/404 won't fix itself, so show it as a page error.
      // A network blip keeps the last numbers on screen and just marks them as old.
      if (err instanceof ApiError && err.status >= 400 && err.status < 500) {
        setError(message);
      } else {
        setStale(true);
      }
    }
  }, [id]);

  // Load once, then every 5 seconds. Skip while the tab is hidden to save requests.
  useEffect(() => {
    if (!isOrganiser) return;
    // load() only sets state after its await, so this is not the synchronous setState the rule fears
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    const timer = setInterval(() => {
      if (!document.hidden) void load();
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [isOrganiser, load]);

  const sorted = useMemo(() => {
    if (!data) return [];
    // Most recent check-ins first, then people not here yet in name order
    return [...data.attendees].sort((a, b) => {
      if (a.checkedInAt && b.checkedInAt) return b.checkedInAt.localeCompare(a.checkedInAt);
      if (a.checkedInAt) return -1;
      if (b.checkedInAt) return 1;
      return a.name.localeCompare(b.name);
    });
  }, [data]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sorted.filter((a) => {
      if (filter === "checkedIn" && !a.checkedInAt) return false;
      if (filter === "pending" && a.checkedInAt) return false;
      if (!q) return true;
      return a.name.toLowerCase().includes(q) || a.email.toLowerCase().includes(q);
    });
  }, [sorted, filter, query]);

  if (sessionLoading) return <PageState loading />;
  if (!isOrganiser) {
    return (
      <Notice
        icon={<ChartIcon className="size-5" />}
        title="Only organisers can see attendance"
        text="Log in with the organiser account to view this page."
      />
    );
  }

  if (error || !data) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <PageState loading={!data} error={error} />
      </main>
    );
  }

  const { event, booked, checkedIn } = data;
  const percent = booked === 0 ? 0 : Math.round((checkedIn / booked) * 100);
  const notYet = booked - checkedIn;

  const filterCounts: Record<AttendeeFilter, number> = {
    all: booked,
    checkedIn,
    pending: notYet,
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <Link
        href={`/events/${event.id}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-fg-muted transition hover:text-fg"
      >
        <ArrowLeftIcon /> Back to event
      </Link>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-accent">
            {formatDateTime(event.startsAt)}
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-fg sm:text-4xl">
            {event.title}
          </h1>
          <p className="mt-1 text-sm text-fg-muted">{event.venue}</p>
        </div>
        <span
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-xs font-semibold uppercase tracking-wide ${
            stale ? "border-warn/35 bg-warn-soft text-warn" : "border-signal/35 bg-signal-soft text-signal-text"
          }`}
        >
          <span className={`size-1.5 rounded-full ${stale ? "bg-warn" : "animate-pulse bg-signal"}`} />
          {stale ? "Reconnecting" : "Live"}
        </span>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-3">
        <Stat label="Booked" value={booked} />
        <Stat label="Checked in" value={checkedIn} tone="signal" />
        <Stat label="Not yet" value={notYet} />
      </div>

      <Card className="mt-3">
        <div className="flex items-baseline justify-between">
          <p className="text-sm font-semibold text-fg">Check-in progress</p>
          <p className="font-mono text-sm font-semibold tabular-nums text-fg">{percent}%</p>
        </div>
        <div
          className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-surface-2"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={booked}
          aria-valuenow={checkedIn}
          aria-label="Checked in out of booked"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-accent to-signal transition-[width] duration-500 ease-out"
            style={{ width: `${percent}%` }}
          />
        </div>
        <p className="mt-3 font-mono text-[11px] text-fg-subtle" aria-live="polite">
          {stale
            ? "Can't reach the server — showing last numbers. Retrying..."
            : `Updates every 5s${updatedAt ? ` · last at ${timeOnly.format(updatedAt)}` : ""}`}
        </p>
      </Card>

      <section className="mt-4 overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow-card)]">
        <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-display text-lg font-bold text-fg">Attendees ({booked})</h2>

          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter attendees">
            {ATTENDEE_FILTERS.map((f) => {
              const active = filter === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(f.key)}
                  className={`relative inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    active ? "text-fg" : "text-fg-muted hover:text-fg"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="attendance-filter-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 -z-0 rounded-full border border-line-strong bg-surface-2"
                    />
                  )}
                  <span className="relative z-10">{f.label}</span>
                  <span className="relative z-10 font-mono text-[10px] tabular-nums text-fg-subtle">
                    {filterCounts[f.key]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {sorted.length > 0 && (
          <div className="border-b border-line px-5 py-3">
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-subtle" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search attendee name or email..."
                aria-label="Search attendees"
                className="block w-full rounded-xl border border-line bg-surface-2/50 py-2 pl-9 pr-9 text-sm text-fg outline-none transition placeholder:text-fg-subtle focus:border-accent focus:bg-surface focus:ring-4 focus:ring-accent-soft"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear attendee search"
                  className="absolute right-2.5 top-1/2 inline-flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-fg-subtle hover:bg-surface-2 hover:text-fg"
                >
                  <XIcon className="size-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {sorted.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-fg-muted">No bookings for this event yet.</p>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm text-fg-muted">No attendees match your filter.</p>
            <Button
              type="button"
              variant="secondary"
              className="mt-4"
              onClick={() => {
                setQuery("");
                setFilter("all");
              }}
            >
              Reset filters
            </Button>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {filtered.map((a) => (
              <li key={a.bookingId} className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-surface-2/35">
                <span
                  aria-hidden
                  className={`flex size-9 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold ${
                    a.checkedInAt ? "bg-signal-soft text-signal-text" : "bg-surface-2 text-fg-muted"
                  }`}
                >
                  {initials(a.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-fg">{a.name}</p>
                  <p className="truncate text-xs text-fg-muted">{a.email}</p>
                </div>
                {a.checkedInAt ? (
                  <span className="shrink-0 rounded-full bg-signal-soft px-2.5 py-1 font-mono text-[11px] font-semibold text-signal-text">
                    In · {timeOnly.format(new Date(a.checkedInAt))}
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full bg-surface-2 px-2.5 py-1 font-mono text-[11px] font-medium text-fg-subtle">
                    Not yet
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

function Stat({ label, value, tone = "default" }: { label: string; value: number; tone?: "default" | "signal" }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4 shadow-[var(--shadow-card)] sm:p-5">
      <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">{label}</p>
      <p
        className={`mt-1.5 font-display text-3xl font-extrabold tabular-nums sm:text-4xl ${
          tone === "signal" ? "text-signal-text" : "text-fg"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

// "Aditi Sharma" -> "AS"
function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}
