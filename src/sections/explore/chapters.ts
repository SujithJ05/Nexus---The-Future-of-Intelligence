/**
 * Explore: one source of truth for copy and timing. Read by the DOM overlay
 * (GSAP timeline) and by the 3D scene (camera keys, reveals), so the text and
 * the camera journey can never drift apart.
 *
 * All timings are scroll progress through the Explore runway (0 -> 1).
 */

export type Range = readonly [start: number, end: number];

export const threshold = {
  label: "Explore",
  headline: ["Enter", "the", "Digital", "Universe."],
  line: "Scroll to travel through three worlds.",
  range: [0, 0.16] as Range,
} as const;

export const chapters = [
  {
    id: "cognition",
    index: "01",
    title: "Cognition",
    line: "Systems that reason, remember and adapt.",
    tags: ["Reason", "Remember", "Adapt"],
    /** Legible tint of the world's accent colour, for type on dark. */
    tint: "#7fe6f7",
    /** Which side of the screen the world sits on (copy takes the other). */
    side: "right",
    // Ends before the camera starts sweeping toward Perception, so the copy is
    // gone before the incoming ring reaches it (the bridge beat has no copy).
    range: [0.19, 0.345] as Range,
  },
  {
    id: "perception",
    index: "02",
    title: "Perception",
    line: "Signals become understanding, in real time.",
    tags: ["Sense", "Interpret", "Understand"],
    tint: "#8fb0ff",
    side: "left",
    range: [0.415, 0.605] as Range,
  },
  {
    id: "creation",
    index: "03",
    title: "Creation",
    line: "Ideas take form the moment they are imagined.",
    tags: ["Imagine", "Compose", "Generate"],
    tint: "#c4b0ff",
    side: "right",
    range: [0.635, 0.815] as Range,
  },
] as const;

export const convergence = {
  label: "Convergence",
  title: "Three worlds. One intelligence.",
  line: "Everything connects.",
  range: [0.855, 1] as Range,
} as const;

/** Progress at which the camera "holds" on each stop (centre of its chapter). */
export const cameraStops = {
  start: 0,
  portal: 0.12,
  cognition: 0.29,
  /** Between Cognition and Perception: a wide beat where both worlds are in frame. */
  bridge: 0.4,
  perception: 0.51,
  creation: 0.725,
  convergence: 0.93,
  end: 1,
} as const;

/** Reduced motion: the scene is rendered once, framed on the convergence view. */
export const REDUCED_PROGRESS = 0.96;
