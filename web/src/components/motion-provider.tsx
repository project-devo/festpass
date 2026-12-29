"use client";

import type { ReactNode } from "react";
import { MotionConfig } from "motion/react";

// Respects the user's OS reduced-motion setting across every motion component in the app
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
