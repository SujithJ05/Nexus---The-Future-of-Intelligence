/**
 * JS mirror of the design tokens declared in `src/app/globals.css`.
 * CSS is the source of truth; this exists only for consumers that cannot read
 * CSS variables (WebGL materials, shaders, canvas drawing). Keep in sync.
 */
export const palette = {
  void: "#000000",
  night: "#03040a",
  midnight: "#0a0f2c",
  blue: "#2f6bff",
  cyan: "#22d3ee",
  violet: "#8b5cf6",
  white: "#e8ecf8",
} as const;
