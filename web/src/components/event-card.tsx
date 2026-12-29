import Link from "next/link";
import type { FestEvent } from "@/lib/api";
import { dayOfMonth, monthShort, weekdayTime } from "@/lib/format";
import { PinIcon } from "@/components/icons";
import { Badge } from "@/components/ui";

export function seatState(seatsLeft: number, capacity: number) {
  if (seatsLeft === 0) return "soldOut" as const;
  if (seatsLeft <= Math.max(5, capacity * 0.1)) return "low" as const;
  return "open" as const;
}

// Lime signal when open, amber when almost gone, muted neutral when sold out
export function SeatsBadge({ seatsLeft, capacity }: { seatsLeft: number; capacity: number }) {
  const state = seatState(seatsLeft, capacity);
  if (state === "soldOut") return <Badge>Sold out</Badge>;
  return (
    <Badge tone={state === "low" ? "warn" : "signal"}>
      <span
        aria-hidden
        className={`size-1.5 rounded-full ${state === "low" ? "animate-pulse bg-warn" : "bg-signal"}`}
      />
      {`${seatsLeft} of ${capacity} seats left`}
    </Badge>
  );
}

// Progress bar that fills up as seats are booked
export function SeatsMeter({ seatsLeft, capacity }: { seatsLeft: number; capacity: number }) {
  const state = seatState(seatsLeft, capacity);
  const booked = capacity - seatsLeft;
  const percent = capacity === 0 ? 0 : Math.round((booked / capacity) * 100);
  const bar = state === "soldOut" ? "bg-fg-subtle" : state === "low" ? "bg-warn" : "bg-accent";

  return (
    <div>
      <div className="flex items-center justify-between text-xs">
        <span
          className={`inline-flex items-center gap-1.5 font-medium ${
            state === "soldOut" ? "text-fg-subtle" : state === "low" ? "text-warn" : "text-fg-muted"
          }`}
        >
          {state === "low" && <span aria-hidden className="size-1.5 animate-pulse rounded-full bg-warn" />}
          {state === "soldOut" ? "Sold out" : state === "low" ? `Only ${seatsLeft} left` : `${seatsLeft} seats left`}
        </span>
        <span className="font-mono text-[11px] tabular-nums text-fg-subtle">
          {booked}/{capacity}
        </span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2">
        <div
          className={`h-full rounded-full transition-[width] duration-500 ease-out ${bar}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

// Ticket-stub date chip with bold vermilion month header band
export function DateChip({ iso, large = false }: { iso: string; large?: boolean }) {
  return (
    <div
      className={`flex shrink-0 flex-col overflow-hidden rounded-xl border border-line-strong bg-surface-2 text-center ${
        large ? "w-16" : "w-12"
      }`}
    >
      <span
        className={`bg-accent font-mono font-semibold tracking-wider text-accent-fg ${
          large ? "py-1 text-[10px]" : "py-0.5 text-[9px]"
        }`}
      >
        {monthShort(iso)}
      </span>
      <span
        className={`flex flex-1 items-center justify-center font-display font-bold leading-none tabular-nums text-fg ${
          large ? "py-2 text-2xl" : "py-1.5 text-lg"
        }`}
      >
        {dayOfMonth(iso)}
      </span>
    </div>
  );
}

export function EventCard({ event }: { event: FestEvent }) {
  const soldOut = event.seatsLeft === 0;
  return (
    <Link
      href={`/events/${event.id}`}
      className={
        "group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface p-5 shadow-[var(--shadow-card)] transition duration-200 " +
        "hover:-translate-y-1 hover:border-accent/55 hover:shadow-[0_18px_36px_-22px_var(--accent)] " +
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      }
    >
      {/* Subtle vermilion top reveal bar on hover */}
      <span
        aria-hidden
        className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-gradient-to-r from-accent to-signal transition-transform duration-300 group-hover:scale-x-100"
      />

      <div className="flex gap-4">
        <DateChip iso={event.startsAt} />
        <div className="min-w-0">
          <h2 className={`font-display text-lg font-bold leading-snug tracking-tight transition-colors ${soldOut ? "text-fg-muted" : "text-fg group-hover:text-accent"}`}>
            {event.title}
          </h2>
          <p className="mt-1 font-mono text-xs text-fg-subtle">{weekdayTime(event.startsAt)}</p>
        </div>
      </div>

      <p className="mt-4 flex items-center gap-1.5 text-sm text-fg-muted">
        <PinIcon className="size-4 shrink-0 text-fg-subtle" />
        <span className="truncate">{event.venue}</span>
      </p>

      <div className="mt-auto pt-5">
        <SeatsMeter seatsLeft={event.seatsLeft} capacity={event.capacity} />
      </div>
    </Link>
  );
}

// Placeholder with the same shape as an EventCard, shown while events load
export function EventCardSkeleton() {
  return (
    <div className="h-full animate-pulse rounded-2xl border border-line bg-surface p-5">
      <div className="flex gap-4">
        <div className="h-12 w-12 rounded-xl bg-surface-2" />
        <div className="flex-1 space-y-2 pt-1">
          <div className="h-4 w-3/4 rounded bg-surface-2" />
          <div className="h-3 w-1/3 rounded bg-surface-2" />
        </div>
      </div>
      <div className="mt-5 h-3 w-1/2 rounded bg-surface-2" />
      <div className="mt-6 h-1.5 rounded-full bg-surface-2" />
    </div>
  );
}
