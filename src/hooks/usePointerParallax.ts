"use client";

import { useEffect, useRef } from "react";

import { useMediaQuery } from "./useMediaQuery";

/**
 * Tracks the pointer as normalised coordinates (-1..1) in a ref, with no React
 * re-renders. Intended for per-frame consumers (R3F `useFrame`). Only active
 * on fine-pointer, hover-capable devices and when `enabled` is true.
 */
export function usePointerParallax(enabled = true) {
  const pointer = useRef({ x: 0, y: 0 });
  const finePointer = useMediaQuery("(hover: hover) and (pointer: fine)");
  const active = enabled && finePointer;

  useEffect(() => {
    const target = pointer.current;
    if (!active) {
      target.x = 0;
      target.y = 0;
      return;
    }

    const onMove = (event: PointerEvent) => {
      target.x = (event.clientX / window.innerWidth) * 2 - 1;
      target.y = -((event.clientY / window.innerHeight) * 2 - 1);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [active]);

  return pointer;
}
