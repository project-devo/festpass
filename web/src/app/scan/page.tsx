"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Html5Qrcode } from "html5-qrcode";
import { api, ApiError } from "@/lib/api";
import { useSession } from "@/components/session";
import { ScanIcon } from "@/components/icons";
import { Notice, PageHeader, PageState, buttonClass } from "@/components/ui";

type ScanResult = { ok: boolean; title: string; studentName?: string; eventTitle?: string };

// How long the green/red screen stays up; scans are ignored meanwhile
const PAUSE_MS = 2000;
// The camera keeps seeing the same QR while the phone is still pointed at it.
// Ignore that same ticket until it has been out of view for this long.
const SAME_TICKET_MS = 3000;

const text = (value: unknown) => (typeof value === "string" ? value : undefined);

export default function ScanPage() {
  const { session, loading } = useSession();
  const isVolunteer = session?.role === "volunteer";

  const [result, setResult] = useState<ScanResult | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [checkedIn, setCheckedIn] = useState(0);

  const busy = useRef(false);
  const lastSeen = useRef({ token: "", at: 0 });

  useEffect(() => {
    if (!isVolunteer) return;

    let scanner: Html5Qrcode | null = null;
    let started: Promise<unknown> | null = null;
    let stopped = false;

    async function handleScan(token: string) {
      const now = Date.now();
      const last = lastSeen.current;
      if (token === last.token && now - last.at < SAME_TICKET_MS) {
        last.at = now; // still in view: keep ignoring it
        return;
      }
      if (busy.current) return; // still showing the previous result
      busy.current = true;
      lastSeen.current = { token, at: now };

      try {
        const res = await api.checkIn(token);
        setResult({ ok: true, title: "Checked in", studentName: res.studentName, eventTitle: res.eventTitle });
        setCheckedIn((n) => n + 1);
        navigator.vibrate?.(150);
      } catch (err) {
        const body = err instanceof ApiError ? err.body : undefined;
        setResult({
          ok: false,
          title: err instanceof Error ? err.message : "Something went wrong",
          studentName: text(body?.studentName),
          eventTitle: text(body?.eventTitle),
        });
        navigator.vibrate?.([100, 80, 100]);
      }

      // Pause, then clear the screen and accept the next scan
      setTimeout(() => {
        setResult(null);
        busy.current = false;
      }, PAUSE_MS);
    }

    // html5-qrcode touches window/document, so load it in the browser only
    import("html5-qrcode").then(({ Html5Qrcode }) => {
      if (stopped) return;
      scanner = new Html5Qrcode("reader");
      started = scanner
        .start(
          { facingMode: "environment" }, // back camera
          { fps: 10, qrbox: { width: 250, height: 250 } },
          (decodedText) => void handleScan(decodedText),
          () => undefined, // "no QR in this frame" fires constantly; ignore it
        )
        .catch(() =>
          setCameraError("Can't open the camera. Allow camera access for this site in your browser, then reload."),
        );
    });

    // Leaving the page: wait for the camera to finish starting, then turn it off
    return () => {
      stopped = true;
      started
        ?.then(() => scanner?.stop())
        .then(() => scanner?.clear())
        .catch(() => undefined);
    };
  }, [isVolunteer]);

  if (loading) return <PageState loading />;

  if (!isVolunteer) {
    return (
      <Notice
        icon={<ScanIcon className="size-5" />}
        title="Only volunteers can scan tickets"
        text="Log in with a volunteer account, for example volunteer1@festpass.test."
        action={
          <Link href="/login" className={buttonClass("primary")}>
            Log in
          </Link>
        }
      />
    );
  }

  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <PageHeader title="Scan tickets" subtitle="Point the back camera at the QR code on a student's pass." />

      {/* Gate Scanner HUD viewport */}
      <div className="relative overflow-hidden rounded-[28px] border border-line-strong bg-[#09090D] shadow-2xl">
        {cameraError ? (
          <p role="alert" className="p-6 text-sm text-rose-300">
            {cameraError}
          </p>
        ) : (
          <>
            <div id="reader" className="min-h-[260px] w-full" />

            {/* Corner targeting brackets + subtle laser sweep (pointer-events-none keeps camera interactive) */}
            <div aria-hidden className="pointer-events-none absolute inset-6">
              <span className="absolute left-0 top-0 size-7 rounded-tl-xl border-l-[3px] border-t-[3px] border-[#B8F230]" />
              <span className="absolute right-0 top-0 size-7 rounded-tr-xl border-r-[3px] border-t-[3px] border-[#B8F230]" />
              <span className="absolute bottom-0 left-0 size-7 rounded-bl-xl border-b-[3px] border-l-[3px] border-[#B8F230]" />
              <span className="absolute bottom-0 right-0 size-7 rounded-br-xl border-b-[3px] border-r-[3px] border-[#B8F230]" />
              <div className="scan-laser h-0.5 w-full rounded-full bg-gradient-to-r from-transparent via-[#B8F230] to-transparent shadow-[0_0_16px_rgba(184,242,48,0.85)]" />
            </div>
          </>
        )}
      </div>

      {/* Live device check-in counter */}
      <div className="mt-4 flex items-center justify-between rounded-2xl border border-line bg-surface px-5 py-4 shadow-[var(--shadow-card)]">
        <span className="flex items-center gap-2.5 text-sm font-medium text-fg-muted">
          <span className="relative flex size-2.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-signal opacity-75" />
            <span className="relative inline-flex size-2.5 rounded-full bg-signal" />
          </span>
          Checked in on this device
        </span>
        <motion.span
          key={checkedIn}
          initial={{ scale: 1.25, color: "var(--signal-text)" }}
          animate={{ scale: 1, color: "var(--fg)" }}
          transition={{ type: "spring", stiffness: 360, damping: 22 }}
          className="font-display text-3xl font-extrabold tabular-nums"
        >
          {checkedIn}
        </motion.span>
      </div>

      <AnimatePresence>{result && <ResultScreen result={result} />}</AnimatePresence>
    </main>
  );
}

// Full-screen green tick or red cross, readable at arm's length at the gate
function ResultScreen({ result }: { result: ScanResult }) {
  return (
    <motion.div
      role="status"
      aria-live="assertive"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center px-6 text-center text-white ${
        result.ok ? "bg-emerald-600" : "bg-rose-600"
      }`}
    >
      <motion.div
        aria-hidden
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 380, damping: 22 }}
        className="flex size-36 items-center justify-center rounded-full bg-white/15 text-7xl font-bold leading-none ring-2 ring-white/30"
      >
        {result.ok ? "✓" : "✕"}
      </motion.div>
      <p className="mt-7 font-display text-4xl font-extrabold tracking-tight">{result.title}</p>
      {result.studentName && <p className="mt-3 text-2xl font-medium">{result.studentName}</p>}
      {result.eventTitle && <p className="mt-1 font-mono text-sm uppercase tracking-wider text-white/80">{result.eventTitle}</p>}
    </motion.div>
  );
}
