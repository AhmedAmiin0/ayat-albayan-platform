export interface MarkProps {
  /** Rendered size (a square box, the emblem is contained); ≤ 32 switches to the Mushaf crop. */
  size?: number;
  /** Decorative by default; `labelled` exposes it as a named image. */
  labelled?: boolean;
}
