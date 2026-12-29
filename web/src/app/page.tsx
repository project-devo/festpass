"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { api, type FestEvent } from "@/lib/api";
import { EventCard, EventCardSkeleton } from "@/components/event-card";
import { HoloTicket } from "@/components/holo-ticket";
import {
  ArrowRightIcon,
  ChartIcon,
  CheckIcon,
  GaugeIcon,
  GithubIcon,
  LockIcon,
  Logo,
  MailIcon,
  ScanIcon,
  ShieldIcon,
  TicketIcon,
} from "@/components/icons";
import { buttonClass } from "@/components/ui";

const REPO_URL = "https://github.com/project-devo/festpass";

// Real numbers from the k6 load tests and the CI test suite (see the README)
const STATS = [
  { value: "500", label: "students booking at the same moment in the load test" },
  { value: "0", label: "oversold seats across 1,500 booking attempts" },
  { value: "14", label: "integration tests on a real Postgres in CI" },
  { value: "3", label: "roles: student, volunteer and organiser" },
];

const STEPS = [
  {
    icon: <TicketIcon className="size-5" />,
    role: "Students",
    title: "Book in one tap",
    text: "Pick an event and tap Book. The QR ticket shows up on screen and lands in your inbox.",
    tone: "bg-accent-soft text-accent",
  },
  {
    icon: <ScanIcon className="size-5" />,
    role: "Volunteers",
    title: "Scan at the gate",
    text: "The phone camera reads the ticket. A full-screen green tick means in; red means used or fake.",
    tone: "bg-signal-soft text-signal-text",
  },
  {
    icon: <ChartIcon className="size-5" />,
    role: "Organisers",
    title: "Watch the hall fill up",
    text: "Create events and follow live attendance that refreshes every five seconds.",
    tone: "bg-warn-soft text-warn",
  },
];

const ENGINEERING = [
  {
    icon: <LockIcon className="size-5" />,
    title: "No overselling",
    text: "A seat is taken in one atomic UPDATE that only succeeds while seats are left, so the last seat goes to exactly one student.",
  },
  {
    icon: <ShieldIcon className="size-5" />,
    title: "Signed QR tickets",
    text: "Each ticket carries an HMAC-signed token. A made-up code fails the check, and a real one scans only once.",
  },
  {
    icon: <MailIcon className="size-5" />,
    title: "Emails off the hot path",
    text: "A pg-boss job queue sends ticket emails with retries, so booking stays fast even when email is slow.",
  },
  {
    icon: <GaugeIcon className="size-5" />,
    title: "Rate limited",
    text: "Upstash Redis caps booking clicks per student and per IP, and answers 429 with a retry time.",
  },
];

export default function LandingPage() {
  const [events, setEvents] = useState<FestEvent[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    api
      .getEvents()
      .then(setEvents)
      .catch(() => setFailed(true));
  }, []);

  return (
    <main className="overflow-x-clip">
      <Hero />

      {/* Proof strip */}
      <section className="border-y border-line bg-surface">
        <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-px bg-line lg:grid-cols-4">
          {STATS.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.38, delay: i * 0.06 }}
              className="bg-surface px-5 py-8 sm:px-8"
            >
              <dt className="sr-only">{s.label}</dt>
              <dd className="font-display text-4xl font-extrabold tracking-tight tabular-nums text-fg sm:text-5xl">
                {s.value}
              </dd>
              <p className="mt-2 text-xs leading-relaxed text-fg-muted sm:text-sm">{s.label}</p>
            </motion.div>
          ))}
        </dl>
      </section>

      <Section eyebrow="How it works" title="One pass for everyone at the fest">
        <div className="grid gap-4 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <motion.div
              key={step.role}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.4, delay: i * 0.07 }}
              className="group rounded-2xl border border-line bg-surface p-6 shadow-[var(--shadow-card)] transition hover:-translate-y-0.5 hover:border-line-strong"
            >
              <div className="flex items-center justify-between">
                <span className={`flex size-11 items-center justify-center rounded-xl ${step.tone}`}>
                  {step.icon}
                </span>
                <span className="font-mono text-xs font-medium text-fg-subtle">0{i + 1}</span>
              </div>
              <p className="mt-6 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-fg-subtle">
                {step.role}
              </p>
              <h3 className="mt-1 font-display text-xl font-bold text-fg">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-fg-muted">{step.text}</p>
            </motion.div>
          ))}
        </div>
      </Section>

      <Section
        eyebrow="Happening soon"
        title="Resonance 2026"
        action={
          <Link href="/events" className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:text-accent-hover">
            All events <ArrowRightIcon />
          </Link>
        }
      >
        {failed ? (
          <p className="text-sm text-fg-muted">
            Couldn&apos;t load events right now.{" "}
            <Link href="/events" className="font-semibold text-accent hover:text-accent-hover">
              Try the events page
            </Link>
          </p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {events
              ? events.slice(0, 3).map((event) => (
                  <li key={event.id}>
                    <EventCard event={event} />
                  </li>
                ))
              : [0, 1, 2].map((i) => (
                  <li key={i}>
                    <EventCardSkeleton />
                  </li>
                ))}
          </ul>
        )}
      </Section>

      <Section eyebrow="Under the hood" title="Built to survive the rush when bookings open">
        <div className="grid gap-4 sm:grid-cols-2">
          {ENGINEERING.map((item, i) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.36, delay: i * 0.05 }}
              className="flex gap-4 rounded-2xl border border-line bg-surface p-6 shadow-[var(--shadow-card)] transition hover:border-line-strong"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-line-strong bg-surface-2 text-accent">
                {item.icon}
              </span>
              <div>
                <h3 className="font-display text-lg font-bold text-fg">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-fg-muted">{item.text}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </Section>

      {/* Closing call to action */}
      <section className="px-4 pb-20 pt-4">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] border border-line-strong bg-[#0E0E14] px-6 py-16 text-center shadow-2xl sm:px-12">
          <div
            aria-hidden
            className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,77,45,0.34),transparent_62%)]"
          />
          <div
            aria-hidden
            className="absolute -bottom-24 right-1/4 h-56 w-56 rounded-full bg-[#B8F230]/15 blur-3xl"
          />
          <div className="bg-grain pointer-events-none absolute inset-0" />
          <div className="relative">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#B8F230]">
              Live sandbox
            </p>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Try it as any role
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-zinc-300">
              One click logs you in as a student, a volunteer or the organiser. Book a pass, scan it, and watch the count go up.
            </p>
            <Link
              href="/login"
              className={buttonClass("primary", "mt-8 px-6 py-3")}
            >
              Open the demo accounts <ArrowRightIcon />
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-7 text-sm text-fg-muted">
          <span className="flex items-center gap-2.5 font-medium text-fg">
            <Logo className="size-6" /> FestPass · college fest ticketing
          </span>
          <a href={REPO_URL} className="inline-flex items-center gap-1.5 transition hover:text-accent">
            <GithubIcon /> Source on GitHub
          </a>
        </div>
      </footer>
    </main>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-line">
      {/* Atmospheric stage backdrop: grid + spotlight glows + subtle film grain */}
      <div aria-hidden className="bg-stage-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black,transparent_75%)]" />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-36 left-[28%] h-96 w-[44rem] -translate-x-1/2 rounded-full bg-accent/18 blur-[110px]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute right-[-6rem] top-20 h-72 w-72 rounded-full bg-signal/12 blur-[100px]"
      />
      <div aria-hidden className="bg-grain pointer-events-none absolute inset-0" />

      <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-14 lg:grid-cols-[1.15fr_0.95fr] lg:pb-24 lg:pt-20">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-surface/90 px-3.5 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-fg-muted shadow-xs backdrop-blur">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-signal opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-signal" />
            </span>
            Bookings open · Resonance 2026
          </span>

          <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.04] tracking-tight text-fg sm:text-6xl lg:text-[4.1rem]">
            College fest passes,{" "}
            <span className="text-accent">without the queue chaos.</span>
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-fg-muted sm:text-lg">
            Book a seat in one tap, get a holographic QR ticket by email, and walk in after a two-second scan. Built so no event is ever
            oversold, even when hundreds of students hit Book at once.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/events" className={buttonClass("primary", "px-6 py-3.5 text-sm")}>
              Browse events <ArrowRightIcon />
            </Link>
            <Link href="/login" className={buttonClass("secondary", "px-6 py-3.5 text-sm")}>
              Try a demo account
            </Link>
          </div>
        </motion.div>

        {/* Interactive 3D holographic sample ticket */}
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col items-center"
        >
          <HoloTicket
            eyebrow="Resonance 2026"
            title="Battle of the Bands"
            subtitle="Fri, 14 Nov · 6:00 pm"
            venue="Open Air Theatre"
            status="sample"
            qrToken="festpass-sample-ticket-not-valid"
            qrSize={152}
            serial="7F3A21C9"
            notchClass="bg-canvas"
            className="max-w-[21rem]"
            floatingBadge={
              <div className="mt-4 flex items-center gap-3 rounded-2xl border border-line-strong bg-surface/95 px-4 py-3 shadow-xl backdrop-blur-md sm:mt-0">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-signal text-[#09090D]">
                  <CheckIcon className="size-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-fg">Checked in</p>
                  <p className="font-mono text-[11px] text-fg-muted">Aditi Sharma · Gate 1</p>
                </div>
              </div>
            }
          />
          <p className="mt-8 hidden font-mono text-[11px] uppercase tracking-[0.16em] text-fg-subtle sm:block">
            Move cursor over the pass
          </p>
        </motion.div>
      </div>
    </section>
  );
}

function Section({ eyebrow, title, action, children }: { eyebrow: string; title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:py-20">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.15em] text-accent">{eyebrow}</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-fg sm:text-4xl">{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
