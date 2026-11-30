"use client";

import { useMemo } from "react";

import { StructurePoints } from "./StructurePoints";
import { createDust } from "./structures";

/**
 * Near-field dust spread along the whole camera path. It is the main source of
 * parallax, which is what makes the fly-through read as travel.
 */
export function DustField({ density }: { density: number }) {
  const buffers = useMemo(() => createDust(Math.round(2200 * density), 0x4e445f31), [density]);
  return <StructurePoints buffers={buffers} size={1.05} alpha={0.75} spread={0} drift={0.4} />;
}
