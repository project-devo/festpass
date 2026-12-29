"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { api, ApiError, type Booking } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { HoloTicket } from "@/components/holo-ticket";
import { TicketIcon } from "@/components/icons";
import { useSession } from "@/components/session";
import { ConfirmModal, Notice, PageHeader, PageState, buttonClass } from "@/components/ui";

export default function TicketsPage() {
  const { session, loading: sessionLoading } = useSession();
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingCancel, setPendingCancel] = useState<Booking | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [cancelError, setCancelError] = useState<{ id: string; message: string } | null>(null);

  useEffect(() => {
    if (!session) return;
    api
      .getMyBookings()
      .then(setBookings)
      .catch((err) => setError(err instanceof Error ? err.message : "Something went wrong"));
  }, [session]);

  async function confirmCancel() {
    if (!pendingCancel) return;
    const booking = pendingCancel;
    setCancellingId(booking.id);
    setCancelError(null);
    try {
      await api.cancelBooking(booking.id);
      // Mark it cancelled on screen too, so the QR disappears without a reload
      setBookings((list) => list?.map((b) => (b.id === booking.id ? { ...b, status: "cancelled" } : b)) ?? null);
      setPendingCancel(null);
    } catch (err) {
      setCancelError({
        id: booking.id,
        message: err instanceof ApiError ? err.message : "Something went wrong",
      });
      setPendingCancel(null);
    } finally {
      setCancellingId(null);
    }
  }

  if (sessionLoading) return <PageState loading />;

  if (!session) {
    return (
      <Notice
        icon={<TicketIcon className="size-5" />}
        title="Log in to see your tickets"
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
      <PageHeader
        title="My tickets"
        subtitle="Tilt your pass for holographic foil. Show the QR code at the gate."
      />

      {error || !bookings ? (
        <PageState loading={!bookings} error={error} />
      ) : bookings.length === 0 ? (
        <Notice
          icon={<TicketIcon className="size-5" />}
          title="No tickets yet"
          text="Book a pass and it will show up here."
          action={
            <Link href="/events" className={buttonClass("primary")}>
              Browse events
            </Link>
          }
        />
      ) : (
        <ul className="space-y-8">
          {bookings.map((booking, i) => {
            const confirmed = booking.status === "confirmed";
            return (
              <motion.li
                key={booking.id}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.36, delay: i * 0.05 }}
              >
                <HoloTicket
                  eyebrow={formatDateTime(booking.event.startsAt)}
                  title={booking.event.title}
                  subtitle={booking.event.venue}
                  status={booking.status}
                  qrToken={booking.qrToken}
                  qrSize={188}
                  serial={booking.id.slice(0, 8).toUpperCase()}
                  notchClass="bg-canvas"
                  footerRight={
                    confirmed && (
                      <button
                        type="button"
                        onClick={() => setPendingCancel(booking)}
                        disabled={cancellingId === booking.id}
                        className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold text-danger transition hover:bg-danger-soft disabled:opacity-50"
                      >
                        {cancellingId === booking.id ? "Cancelling..." : "Cancel"}
                      </button>
                    )
                  }
                />
                {cancelError?.id === booking.id && (
                  <p className="mt-2 text-center text-sm font-medium text-danger">{cancelError.message}</p>
                )}
              </motion.li>
            );
          })}
        </ul>
      )}

      <ConfirmModal
        open={Boolean(pendingCancel)}
        title="Cancel this pass?"
        description={
          pendingCancel ? (
            <>
              Your seat for <span className="font-semibold text-fg">{pendingCancel.event.title}</span> will be released immediately so another student can book it.
            </>
          ) : null
        }
        confirmLabel="Cancel pass"
        cancelLabel="Keep pass"
        tone="danger"
        loading={pendingCancel ? cancellingId === pendingCancel.id : false}
        onConfirm={() => void confirmCancel()}
        onClose={() => setPendingCancel(null)}
      />
    </main>
  );
}
