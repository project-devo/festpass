"use client";

import { useSyncExternalStore } from "react";
import { motion } from "motion/react";
import { isServerSlow, subscribe } from "@/lib/server-status";

// Shown while any API request has taken more than 3 seconds (Render free tier waking up)
export function WakingNotice() {
  // The third argument is the value used on the server render: never slow there
  const slow = useSyncExternalStore(subscribe, isServerSlow, () => false);
  if (!slow) return null;

  return (
    <motion.div
      role="status"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 320, damping: 26 }}
      className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-sm rounded-2xl border border-warn/40 bg-surface/95 px-4 py-3 shadow-2xl backdrop-blur-md"
    >
      <p className="flex items-center gap-2 text-sm font-semibold text-warn">
        <span className="size-3 shrink-0 animate-spin rounded-full border-2 border-warn border-t-transparent" />
        Waking up the server...
      </p>
      <p className="mt-1 text-xs text-fg-muted">
        The free hosting tier sleeps when nobody uses it. The first request can take up to a minute.
      </p>
    </motion.div>
  );
}
