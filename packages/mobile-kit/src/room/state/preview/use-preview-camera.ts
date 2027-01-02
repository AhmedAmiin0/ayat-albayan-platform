import { useEffect, useEffectEvent, useState } from 'react';
import type { MicProblem } from '../../model/mic';
import type { PreviewAnswer, PreviewCamera } from '../../model/room-ports.types';
import type { RoomPlatform } from '../../model/room-types';
import type { PreviewView } from './preview.types';

interface PreviewCameraInput {
  platform: Pick<RoomPlatform, 'openPreview'>;
  /** The preview shows and its camera is wanted and allowed. */
  open: boolean;
  report: (problem: MicProblem) => void;
}

const OFF: PreviewView = { state: 'off', streamUrl: null };
const OPENING: PreviewView = { state: 'opening', streamUrl: null };

interface Opened {
  camera: PreviewCamera | null;
  view: PreviewView;
  problem: MicProblem | null;
}

function openedBy(answer: PreviewAnswer): Opened {
  if (answer === 'refused') {
    return { camera: null, view: { state: 'refused', streamUrl: null }, problem: 'blocked' };
  }
  const view: PreviewView = answer
    ? { state: 'on', streamUrl: answer.streamUrl }
    : { state: 'failed', streamUrl: null };
  return { camera: answer, view, problem: answer ? null : 'failed' };
}

/** One's own camera while the preview shows; closed when it goes, and on unmount. */
export function usePreviewCamera({ platform, open, report }: PreviewCameraInput) {
  const [view, setView] = useState(OPENING);
  const [round, setRound] = useState(0);
  const tell = useEffectEvent(report);
  useEffect(() => {
    if (!open) return undefined;
    let live = true;
    let close: () => void = () => undefined;
    void platform.openPreview().then((answer) => {
      const { camera, view: next, problem } = openedBy(answer);
      if (!live) {
        camera?.stop();
        return;
      }
      if (camera) close = () => camera.stop();
      if (problem) tell(problem);
      setView(next);
    });
    return () => {
      live = false;
      close();
      setView(OPENING);
    };
  }, [open, round, platform]);
  return { view: open ? view : OFF, again: () => setRound((n) => n + 1) };
}
