import { useEffect, useState } from 'react';
import { micBefore } from '../model/mic-problem';
import type { CamMic } from '../model/mic.types';
import type { PreviewCamera, RoomPlatform } from '../model/room-types';

/**
 * The step before joining: what the user leaves on, and one's own camera while the preview shows
 * (closed when it goes, and on unmount).
 */
export function useRoomPreview(platform: RoomPlatform, showing: boolean, access: CamMic) {
  const { answer, askMic } = access;
  const [wanted, setWanted] = useState({ mic: true, cam: true });
  const [camera, setCamera] = useState<PreviewCamera | null>(null);
  const mic = micBefore(answer.mic, wanted.mic);
  const open = showing && wanted.cam && answer.cam === 'granted';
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
    wanted,
    mic,
    streamUrl: open ? (camera?.streamUrl ?? null) : null,
    toggleMic: () => {
      setWanted((w) => ({ ...w, mic: !mic.on }));
      if (answer.mic !== 'granted') void askMic();
    },
    toggleCam: () => setWanted((w) => ({ ...w, cam: !w.cam })),
  };
}
