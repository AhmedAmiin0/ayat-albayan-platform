export interface ServerClockState {
  /** The API's time minus this device's time, in ms: 0 until an answer carries a Date header. */
  offsetMs: number;
}
