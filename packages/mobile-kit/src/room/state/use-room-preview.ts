import { useEffect, useState } from 'react';
import { mediaWish } from '../model/cam-mic';
import { refusalOf } from '../model/mic';
import type { CamMic } from '../model/mic';
import type { PreviewCamera, RoomPlatform } from '../model/room-types';
import type { Wish } from './wish';

interface PreviewInput {
  platform: RoomPlatform;
  showing: boolean;
  access: CamMic;
  wish: Pick<Wish, 'wanted' | 'choose'>;
}

/**
 * The step before joining: what the user leaves on, and one's own camera while the preview shows
 * (closed when it goes, and on unmount).
 */
export function useRoomPreview({ platform, showing, access, wish }: PreviewInput) {
  const { answer, ask, askMic, openSettings } = access;
  const { wanted, choose } = wish;
  const [camera, setCamera] = useState<PreviewCamera | null>(null);
  /** As joining would have them: never on while the phone refuses it. */
  const on = mediaWish(answer, wanted);
  const refusal = refusalOf(answer, wanted);
  const open = showing && on.cam;
  useEffect(() => {
    if (!open) return undefined;
    let live = true;
    let opened: PreviewCamera | null = null;
    void platform.openPreview().then((cam) => {
      if (live) {
        opened = cam;
        setCamera(cam);
      } else cam?.stop();
    });
    return () => {
      live = false;
      opened?.stop();
      setCamera(null);
    };
  }, [open, platform]);
  return {
    on,
    refusal,
    openSettings,
    streamUrl: open ? (camera?.streamUrl ?? null) : null,
    toggleMic: () => {
      choose({ mic: !on.mic });
      if (answer.mic !== 'granted') void askMic();
    },
    toggleCam: () => {
      choose({ cam: !on.cam });
      if (answer.cam !== 'granted') void ask();
    },
    /** The notice's button: what it names is asked for, both in one dialog. */
    allow: () => void (refusal?.devices === 'mic' ? askMic() : ask()),
  };
}
