"use client";

import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";

import { SmoothScrollProvider } from "./SmoothScrollProvider";

/** All client-side providers, composed in one place for the root layout. */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <SmoothScrollProvider>{children}</SmoothScrollProvider>
    </MotionConfig>
  );
}
