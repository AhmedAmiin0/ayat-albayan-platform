import type { MediaFailure } from '@ab/web-kit/classroom/room/components/room-types';
import { mediaFault } from '@ab/web-kit/classroom/room/device-trouble';
import type { KeptDevice, Reopener } from './own-media.types';

/** At once, then twice more: an app that is being closed lets go of the camera after a moment. */
const WAITS_MS = [0, 1500, 3000] as const;

/** A refused device is only refused again until the person allows it in the browser. */
const isWorthATry = ({ error }: MediaFailure): boolean => mediaFault(error) !== 'denied';

const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/**
 * Opens a device again that nobody closed; `lost` hears of one that stays shut after the last try.
 */
export function reopener(kept: KeptDevice, lost: (loss: MediaFailure) => void): Reopener {
  let wanted = false;
  // Each run of tries has its own number, so a press, a new run or a hidden page ends the last one.
  let run = 0;

  const opened = async (): Promise<MediaFailure | null> => {
    try {
      await kept.open();
      return null;
    } catch (error) {
      return { device: kept.device, error };
    }
  };
  const tryAgain = async (mine: number, waits: readonly number[]): Promise<void> => {
    const [wait = 0, ...later] = waits;
    await pause(wait);
    if (mine !== run) return;
    const failure = await opened();
    if (mine === run) settle(failure, later);
  };
  /** After a try: the device is open, it is tried later, or it stays shut. */
  function settle(failure: MediaFailure | null, later: readonly number[]) {
    wanted = failure !== null && later.length > 0 && isWorthATry(failure);
    if (wanted) void tryAgain(run, later);
    else if (failure) lost(failure);
  }

  return {
    want: () => void (wanted = true),
    park: () => {
      if (!kept.isOn()) return;
      wanted = true;
      kept.close().catch(() => undefined);
    },
    pause: () => void (run += 1),
    resume: () => {
      if (!wanted) return;
      run += 1;
      void tryAgain(run, WAITS_MS);
    },
    forget: () => {
      wanted = false;
      run += 1;
    },
  };
}
