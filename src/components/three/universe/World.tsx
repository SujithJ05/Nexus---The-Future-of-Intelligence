"use client";

import type { ReactNode, Ref } from "react";
import type * as THREE from "three";

import { WorldContext, type WorldValue } from "./state";

type WorldProps = {
  value: WorldValue;
  position: readonly [number, number, number];
  scale: number;
  groupRef?: Ref<THREE.Group>;
  children: ReactNode;
};

/**
 * Places one world in the universe and provides its reveal + accent colours to
 * every layer inside it. The scene owns the pointer-driven tilt (via the ref);
 * each world's own internal motion lives in its component.
 */
export function World({ value, position, scale, groupRef, children }: WorldProps) {
  return (
    <WorldContext.Provider value={value}>
      <group ref={groupRef} position={[position[0], position[1], position[2]]} scale={scale}>
        {children}
      </group>
    </WorldContext.Provider>
  );
}
