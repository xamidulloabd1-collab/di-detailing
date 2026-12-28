/**
 * Shared spring physics presets for Framer Motion.
 * Tuned for a premium, controlled feel — not overly bouncy.
 *
 * stiffness  — how strongly the spring pulls (higher = snappier)
 * damping    — how quickly oscillation dies (higher = less bounce)
 * mass       — virtual mass (higher = slower, heavier)
 * restDelta  — when to stop (smaller = more precise settle)
 */

export const springs = {
  /** Soft entrance for sections and cards */
  gentle: {
    type: "spring" as const,
    stiffness: 90,
    damping: 18,
    mass: 0.85,
    restDelta: 0.01,
  },
  /** Default UI motion — balanced */
  soft: {
    type: "spring" as const,
    stiffness: 140,
    damping: 22,
    mass: 0.8,
    restDelta: 0.01,
  },
  /** Nav indicator, small UI elements */
  snappy: {
    type: "spring" as const,
    stiffness: 380,
    damping: 32,
    mass: 0.6,
    restDelta: 0.005,
  },
  /** Mobile menu, overlays */
  layout: {
    type: "spring" as const,
    stiffness: 260,
    damping: 28,
    mass: 0.7,
    restDelta: 0.01,
  },
  /** Hero text cascade — slightly slower, elegant */
  hero: {
    type: "spring" as const,
    stiffness: 80,
    damping: 16,
    mass: 1,
    restDelta: 0.01,
  },
  /** Subtle scale on success states */
  pop: {
    type: "spring" as const,
    stiffness: 220,
    damping: 18,
    mass: 0.7,
    restDelta: 0.01,
  },
} as const;

export type SpringName = keyof typeof springs;
