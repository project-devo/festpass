"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "motion/react";
import { api, ApiError } from "@/lib/api";
import { useSession } from "@/components/session";
import { ArrowRightIcon, ChartIcon, Logo, ScanIcon, TicketIcon } from "@/components/icons";
import { Alert, Button, Card, Input } from "@/components/ui";

// Seeded demo accounts so a visitor can try every role with one click
const DEMO_LOGINS = [
  {
    role: "Student",
    icon: TicketIcon,
    hint: "Book a pass, tilt your QR ticket",
    email: "student1@festpass.test",
    password: "student123",
    tone: "bg-accent-soft text-accent group-hover:bg-accent group-hover:text-accent-fg",
  },
  {
    role: "Volunteer",
    icon: ScanIcon,
    hint: "Scan tickets at the gate HUD",
    email: "volunteer1@festpass.test",
    password: "volunteer123",
    tone: "bg-signal-soft text-signal-text group-hover:bg-signal group-hover:text-[#09090D]",
  },
  {
    role: "Organiser",
    icon: ChartIcon,
    hint: "Create events, watch live attendance",
    email: "organiser@festpass.test",
    password: "organiser123",
    tone: "bg-warn-soft text-warn group-hover:bg-warn group-hover:text-[#09090D]",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const { refresh } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Takes the email and password as arguments so the demo buttons can log in without waiting for state to update
  async function submit(loginEmail: string, loginPassword: string) {
    setError(null);
    setLoading(true);
    try {
      await api.login(loginEmail, loginPassword);
      await refresh();
      router.push("/events");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
      setLoading(false);
    }
  }

  function loginAsDemo(demo: (typeof DEMO_LOGINS)[number]) {
    setEmail(demo.email);
    setPassword(demo.password);
    void submit(demo.email, demo.password);
  }

  return (
    <main className="relative mx-auto w-full max-w-md px-4 py-14">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 left-1/2 -z-10 h-64 w-96 -translate-x-1/2 rounded-full bg-accent/15 blur-[90px]"
      />

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="flex flex-col items-center text-center">
          <Logo className="size-11" />
          <h1 className="mt-5 font-display text-3xl font-bold tracking-tight text-fg">Log in to FestPass</h1>
          <p className="mt-1.5 text-sm text-fg-muted">Book passes and pull up your holographic tickets.</p>
        </div>

        <Card className="mt-8">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submit(email, password);
            }}
            className="space-y-4"
          >
            {error && <Alert>{error}</Alert>}
            <Input
              label="Email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              label="Password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <Button type="submit" loading={loading} className="w-full">
              Log in
            </Button>
          </form>
        </Card>

        <div className="mt-8 flex items-center gap-3 font-mono text-[11px] font-medium uppercase tracking-wider text-fg-subtle">
          <span className="h-px flex-1 bg-line" />
          or try a demo account
          <span className="h-px flex-1 bg-line" />
        </div>

        <div className="mt-4 space-y-2.5">
          {DEMO_LOGINS.map((demo) => (
            <button
              key={demo.role}
              type="button"
              disabled={loading}
              onClick={() => loginAsDemo(demo)}
              className={
                "group flex w-full cursor-pointer items-center gap-4 rounded-2xl border border-line bg-surface px-4 py-3.5 text-left transition " +
                "hover:-translate-y-0.5 hover:border-line-strong hover:bg-surface-2/60 disabled:cursor-not-allowed disabled:opacity-50 " +
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              }
            >
              <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors ${demo.tone}`}>
                <demo.icon className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-base font-bold text-fg">{demo.role}</span>
                <span className="block text-xs text-fg-muted">{demo.hint}</span>
                <span className="mt-0.5 block break-all font-mono text-[11px] text-fg-subtle">
                  {demo.email} / {demo.password}
                </span>
              </span>
              <ArrowRightIcon className="size-4 shrink-0 text-fg-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-fg" />
            </button>
          ))}
        </div>

        <p className="mt-8 text-center text-sm text-fg-muted">
          New here?{" "}
          <Link href="/register" className="font-semibold text-accent hover:text-accent-hover">
            Create an account
          </Link>
        </p>
      </motion.div>
    </main>
  );
}
