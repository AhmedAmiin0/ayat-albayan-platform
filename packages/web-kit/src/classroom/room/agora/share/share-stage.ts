import type { AgoraScreenKind } from '@ab/schedule';
import type { ILocalVideoTrack } from 'agora-rtc-sdk-ng/esm';
import { inTurn } from '@ab/web-kit/classroom/room/agora/wire';
import { refused } from '@ab/web-kit/classroom/room/engine';
import type { Showing, ShareStage, StageOptions } from './share.types';

/** The one picture this page shows beside its camera: the next one closes the last. */
export function createStage({ open, changed }: StageOptions): ShareStage {
  const turn = inTurn();
  let showing: Showing | null = null;
  let closed = false;

  const stayOpen = () => {
    if (closed) throw refused('Cancelled');
  };
  const stopNow = async (): Promise<void> => {
    const gone = showing;
    if (!gone) return;
    showing = null;
    gone.track.close();
    changed();
    await gone.client.leave().catch(() => undefined);
  };
  /** Stops this picture only: another one may have taken its place since. */
  const stopIf = (isIt: (now: Showing) => boolean) =>
    turn(async () => {
      if (showing && isIt(showing)) await stopNow();
    });
  const show = async (kind: AgoraScreenKind, track: ILocalVideoTrack): Promise<void> => {
    const over = () => void stopIf((now) => now.track === track);
    // The browser's own «stop sharing» button.
    track.on('track-ended', over);
    try {
      stayOpen();
      await stopNow();
      showing = { kind, track, client: await open(kind, track, over) };
      if (closed) await stopNow();
      stayOpen();
      changed();
    } catch (error) {
      track.close();
      throw error;
    }
  };
  return {
    now: () => showing,
    show: (kind, track) => turn(() => show(kind, track)),
    stopIf,
    close: () => {
      closed = true;
      void stopNow();
    },
  };
}
