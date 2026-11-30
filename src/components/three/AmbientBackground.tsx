"use client";

import dynamic from "next/dynamic";

/**
 * Fixed, non-interactive 3D backdrop behind the page content. Three.js and
 * R3F are code-split into their own chunk and never run on the server
 * (`ssr: false`), so they cannot block first paint or cause hydration issues.
 */
const AmbientScene = dynamic(() => import("./AmbientScene"), { ssr: false });

export function AmbientBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
      <AmbientScene />
    </div>
  );
}
