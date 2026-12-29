"use client";

import { useState, type PointerEvent, type ReactNode } from "react";
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { Perforation } from "@/components/perforation";
import { TicketQr } from "@/components/ticket-qr";
import { Badge } from "@/components/ui";

type HoloTicketProps = {
  eyebrow: string;
  title: string;
  subtitle: string;
  venue?: string;
  status?: "confirmed" | "cancelled" | "sample";
  qrToken?: string;
  qrSize?: number;
  serial: string;
  notchClass?: string;
  footerRight?: ReactNode;
  floatingBadge?: ReactNode;
  className?: string;
  disabledTilt?: boolean;
};

// Signature FestPass component: cursor-reactive 3D spring ticket with iridescent security foil.
// The QR code always sits inside a pure white mat above the foil so gate scanners read it reliably.
export function HoloTicket({
  eyebrow,
  title,
  subtitle,
  venue,
  status = "confirmed",
  qrToken,
  qrSize = 176,
  serial,
  notchClass = "bg-canvas",
  footerRight,
  floatingBadge,
  className = "",
  disabledTilt = false,
}: HoloTicketProps) {
  const prefersReducedMotion = useReducedMotion();
  const isCancelled = status === "cancelled";
  const tiltEnabled = !isCancelled && !disabledTilt && !prefersReducedMotion;

  const [hovered, setHovered] = useState(false);

  // Normalized pointer coordinates relative to card center: [-0.5, 0.5]
  const px = useMotionValue(0);
  const py = useMotionValue(0);

  const springConfig = { stiffness: 240, damping: 24, mass: 0.6 };
  const smoothX = useSpring(px, springConfig);
  const smoothY = useSpring(py, springConfig);

  const rotateX = useTransform(smoothY, [-0.5, 0.5], [10, -10]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-12, 12]);

  // Foil highlight position follows pointer smoothly
  const glowX = useTransform(smoothX, [-0.5, 0.5], [0, 100]);
  const glowY = useTransform(smoothY, [-0.5, 0.5], [0, 100]);
  const foilAngle = useTransform(smoothX, [-0.5, 0.5], [105, 165]);

  const glareBg = useMotionTemplate`radial-gradient(280px circle at ${glowX}% ${glowY}%, rgba(255, 255, 255, 0.28), transparent 62%)`;
  const holoBg = useMotionTemplate`linear-gradient(${foilAngle}deg, transparent 15%, rgba(255, 77, 45, 0.24) 36%, rgba(184, 242, 48, 0.22) 50%, rgba(125, 211, 252, 0.22) 64%, rgba(192, 132, 252, 0.2) 76%, transparent 90%)`;

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!tiltEnabled) return;
    const rect = event.currentTarget.getBoundingClientRect();
    px.set((event.clientX - rect.left) / rect.width - 0.5);
    py.set((event.clientY - rect.top) / rect.height - 0.5);
  }

  function handlePointerLeave() {
    setHovered(false);
    px.set(0);
    py.set(0);
  }

  return (
    <div
      className={`relative mx-auto w-full max-w-sm ${className}`}
      style={{ perspective: "1100px" }}
      onPointerEnter={() => {
        if (tiltEnabled) setHovered(true);
      }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <motion.div
        style={
          tiltEnabled
            ? { rotateX, rotateY, transformStyle: "preserve-3d" }
            : undefined
        }
        className={`relative rounded-[28px] border bg-surface transition-shadow duration-300 ${
          isCancelled
            ? "border-line opacity-65"
            : hovered
              ? "border-line-strong shadow-[0_28px_60px_-24px_rgba(255,77,45,0.34),0_18px_40px_-20px_rgba(0,0,0,0.65)]"
              : "border-line-strong shadow-[var(--shadow-card)]"
        }`}
      >
        {/* Top signature foil bar */}
        <div
          aria-hidden
          className={`h-1.5 w-full rounded-t-[27px] ${
            isCancelled
              ? "bg-surface-2"
              : "bg-gradient-to-r from-accent via-signal to-accent"
          }`}
        />

        {/* Iridescent foil & specular sheen layer (clipped inside ticket, ignores pointer events) */}
        {tiltEnabled && (
          <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[27px]">
            <motion.div
              className="absolute inset-0 transition-opacity duration-300"
              style={{
                background: holoBg,
                opacity: hovered ? 1 : 0.16,
                mixBlendMode: "screen",
              }}
            />
            <motion.div
              className="absolute inset-0 transition-opacity duration-300"
              style={{
                background: glareBg,
                opacity: hovered ? 0.9 : 0,
              }}
            />
          </div>
        )}

        {/* Upper pass stub */}
        <div className="relative z-10 flex items-start justify-between gap-3 p-6 pb-5">
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
              {eyebrow}
            </p>
            <h3 className="mt-2 font-display text-xl font-bold leading-tight tracking-tight text-fg sm:text-2xl">
              {title}
            </h3>
            <p className="mt-1.5 text-sm text-fg-muted">{subtitle}</p>
            {venue && <p className="mt-0.5 text-xs text-fg-subtle">{venue}</p>}
          </div>

          {status === "confirmed" && <Badge tone="signal">Confirmed</Badge>}
          {status === "cancelled" && <Badge tone="neutral">Cancelled</Badge>}
          {status === "sample" && <Badge tone="accent">Sample</Badge>}
        </div>

        {/* Perforation cut line */}
        <div className="relative z-10">
          <Perforation notchClass={notchClass} />
        </div>

        {/* Lower stub: solid white QR mat so dark mode & holo foil never affect scannability */}
        <div className="relative z-10 p-6 pt-5">
          {!isCancelled && qrToken ? (
            <div className="flex flex-col items-center">
              <div
                className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-black/10"
                style={tiltEnabled ? { transform: "translateZ(20px)" } : undefined}
              >
                <TicketQr token={qrToken} size={qrSize} />
              </div>
              <div className="mt-4 flex w-full items-center justify-between gap-3 pt-1">
                <p className="font-mono text-[11px] font-medium tracking-[0.14em] text-fg-subtle">
                  ADMIT ONE · #{serial}
                </p>
                {footerRight}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <p className="font-mono text-[11px] font-medium tracking-[0.14em] text-fg-subtle">
                VOID · #{serial}
              </p>
              <span className="font-mono text-[11px] uppercase tracking-wider text-fg-subtle">
                Seat released
              </span>
            </div>
          )}
        </div>

        {/* Optional floating parallax badge (used on the landing Hero pass) */}
        {floatingBadge && (
          <div
            className="relative z-20 sm:absolute sm:-bottom-5 sm:-left-6"
            style={tiltEnabled ? { transform: "translateZ(36px)" } : undefined}
          >
            {floatingBadge}
          </div>
        )}
      </motion.div>
    </div>
  );
}
