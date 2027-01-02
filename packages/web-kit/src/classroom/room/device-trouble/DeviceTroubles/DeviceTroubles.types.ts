import type { DeviceTrouble } from '@ab/web-kit/classroom/room/device-trouble/device-trouble.schemas';

export interface DeviceTroublesProps {
  troubles: readonly DeviceTrouble[];
  /** Asks the browser for the troubled devices again. */
  onRetry: () => void;
  /** Leaves the room before Chrome opens: the in-app browser keeps this page alive behind it. */
  onLeave?: (() => void) | undefined;
  /** Goes on without them; absent: the notice stays until they open. */
  onClose?: (() => void) | undefined;
}
