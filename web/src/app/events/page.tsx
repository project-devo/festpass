"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import { api, type FestEvent } from "@/lib/api";
import { EventCard, EventCardSkeleton, seatState } from "@/components/event-card";
import { CalendarIcon, PlusIcon, SearchIcon, XIcon } from "@/components/icons";
import { useSession } from "@/components/session";
import { Button, Notice, PageHeader, PageState, buttonClass } from "@/components/ui";

type FilterKey = "all" | "open" | "low" | "soldOut";

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "open", label: "Open" },
  { key: "low", label: "Almost gone" },
  { key: "soldOut", label: "Sold out" },
];

export default function EventsPage() {
  const { session } = useSession();
  const [events, setEvents] = useState<FestEvent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");

  useEffect(() => {
    api
      .getEvents()
      .then(setEvents)
      .catch((err) => setError(err instanceof Error ? err.message : "Something went wrong"));
  }, []);

  const counts = useMemo(() => {
    const base = { all: 0, open: 0, low: 0, soldOut: 0 };
    if (!events) return base;
    base.all = events.length;
    for (const ev of events) {
      base[seatState(ev.seatsLeft, ev.capacity)] += 1;
    }
    return base;
  }, [events]);

  const filtered = useMemo(() => {
    if (!events) return null;
    const q = query.trim().toLowerCase();
    return events.filter((ev) => {
      if (filter !== "all" && seatState(ev.seatsLeft, ev.capacity) !== filter) return false;
      if (!q) return true;
      return ev.title.toLowerCase().includes(q) || ev.venue.toLowerCase().includes(q);
    });
  }, [events, filter, query]);

  const hasActiveFilters = filter !== "all" || query.trim().length > 0;

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <PageHeader
        title="Events"
        subtitle={
          events
            ? `Resonance 2026 · ${events.length} ${events.length === 1 ? "event" : "events"}`
            : "Pick an event to see details and book a pass."
        }
        action={
          session?.role === "organiser" && (
            <Link href="/events/new" className={buttonClass("primary")}>
              <PlusIcon /> Create event
            </Link>
          )
        }
      />

      {error ? (
        <PageState error={error} />
      ) : events?.length === 0 ? (
        <Notice icon={<CalendarIcon className="size-5" />} title="No events yet" text="Check back soon." />
      ) : (
        <>
          {/* Search and availability filter bar */}
          <div className="mb-7 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative w-full md:max-w-xs">
              <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-fg-subtle" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title or venue..."
                aria-label="Search events by title or venue"
                className="block w-full rounded-xl border border-line bg-surface py-2.5 pl-10 pr-9 text-sm text-fg outline-none transition placeholder:text-fg-subtle hover:border-line-strong focus:border-accent focus:ring-4 focus:ring-accent-soft"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 inline-flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-fg-subtle hover:bg-surface-2 hover:text-fg"
                >
                  <XIcon className="size-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter events by availability">
              {FILTERS.map((f) => {
                const active = filter === f.key;
                return (
                  <button
                    key={f.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(f.key)}
                    className={`relative inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                      active ? "text-accent-fg" : "border border-line bg-surface text-fg-muted hover:border-line-strong hover:text-fg"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="events-filter-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 -z-10 rounded-full bg-accent shadow-xs"
                      />
                    )}
                    {f.label}
                    {events && (
                      <span
                        className={`font-mono text-[10px] tabular-nums ${
                          active ? "text-accent-fg/80" : "text-fg-subtle"
                        }`}
                      >
                        {counts[f.key]}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {filtered && filtered.length === 0 ? (
            <Notice
              icon={<SearchIcon className="size-5" />}
              title="No matching events"
              text="Try a different search term or availability filter."
              action={
                hasActiveFilters && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      setQuery("");
                      setFilter("all");
                    }}
                  >
                    Reset filters
                  </Button>
                )
              }
            />
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered
                ? filtered.map((event) => (
                    <li key={event.id}>
                      <EventCard event={event} />
                    </li>
                  ))
                : [0, 1, 2, 3, 4, 5].map((i) => (
                    <li key={i}>
                      <EventCardSkeleton />
                    </li>
                  ))}
            </ul>
          )}
        </>
      )}
    </main>
  );
}
