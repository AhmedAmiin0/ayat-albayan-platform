/** Under a few seconds no other app has had the camera: a glance, or a quick answer to a box. */
const GLANCE_MS = 3_000;
/** Android closes the camera of an app this long after it went out of sight. */
const OUT_OF_SIGHT_MS = 60_000;

interface Absence {
  /** One of the phone's own boxes stood over the app, which then stayed in sight behind it. */
  box: number;
  /** From its answer on, or from the start without one, until the return. */
  out: number;
}

/** Away for real, so that the phone or another app may have taken the camera. */
export const wasAway = ({ box, out }: Absence): boolean =>
  out >= GLANCE_MS || box + out >= OUT_OF_SIGHT_MS;
