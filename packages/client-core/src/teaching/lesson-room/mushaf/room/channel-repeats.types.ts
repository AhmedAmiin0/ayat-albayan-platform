/** A round of repeats: `arm` starts it over, `stop` drops what is left of it. */
export interface Repeats {
  arm: () => void;
  stop: () => void;
}

/** A throttled call: `fire` runs at most once per gap, `stop` ends the gap. */
export interface Throttled {
  fire: () => void;
  stop: () => void;
}
