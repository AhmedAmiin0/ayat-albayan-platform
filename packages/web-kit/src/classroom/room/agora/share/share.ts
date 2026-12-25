import { openScreenClient } from './screen-client';
import { createStage } from './share-stage';
import { boardVideo, captureScreen } from './share-tracks';
import type { Share, ShareOptions } from './share.types';

/** One share at a time: a board takes the place of a running screen, and the other way round. */
export function createShare({ seat, grant, refused, changed }: ShareOptions): Share {
  const mine = new Set<number>();
  const named = (uid: number) => void mine.add(uid);
  const stage = createStage({
    open: (kind, track, dropped) =>
      openScreenClient({ seat, grant, refused, kind, track, named, dropped }),
    changed,
  });
  return {
    shown: () => {
      const now = stage.now();
      return now && { kind: now.kind, video: now.track.getMediaStreamTrack() };
    },
    setScreen: async (on) => {
      if (!on) return stage.stopIf((now) => now.kind === 'screen');
      // First of all: the browser opens its picker only in the tick of the tap.
      return stage.show('screen', await captureScreen());
    },
    setBoard: (canvas) =>
      canvas
        ? stage.show('board', boardVideo(canvas))
        : stage.stopIf((now) => now.kind === 'board'),
    stop: () => stage.stopIf(() => true),
    close: stage.close,
    isMine: (uid) => mine.has(uid),
  };
}
