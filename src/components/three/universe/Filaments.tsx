"use client";

import { useMemo } from "react";

import type { WorldLayout } from "./layout";
import { WorldContext, type WorldValue } from "./state";
import { StructurePoints } from "./StructurePoints";
import { createFilamentNetwork } from "./structures";

/**
 * Glowing connections between the worlds, with pulses running along their
 * length. Each pair is its own layer with its own reveal: the first two draw
 * on while the camera travels between the worlds they join (so the journey
 * is threaded together), and all three are complete at convergence.
 */
export function Filaments({
  layout,
  density,
  pairs,
}: {
  layout: WorldLayout;
  density: number;
  /** One world value (reveal + accent) per pair of worlds. */
  pairs: readonly WorldValue[];
}) {
  const buffers = useMemo(
    () => createFilamentNetwork(layout.worlds, density),
    [layout, density],
  );

  return (
    <>
      {buffers.map((pair, index) => (
        <WorldContext.Provider key={index} value={pairs[index]}>
          <StructurePoints
            buffers={pair}
            size={1.5}
            alpha={0.95}
            grow
            pulse={1.5}
            pulseFreq={3}
            pulseSpeed={0.22}
          />
        </WorldContext.Provider>
      ))}
    </>
  );
}
