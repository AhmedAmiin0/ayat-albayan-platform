import { mediaWish } from '../../model/cam-mic';
import { refusalOf } from '../../model/mic';
import type { CamMic, MicProblem } from '../../model/mic';
import type { RoomPlatform } from '../../model/room-types';
import type { Wish } from '../wish';
import type { PreviewState } from './preview.schemas';
import { usePreviewCamera } from './use-preview-camera';

interface PreviewInput {
  platform: RoomPlatform;
  showing: boolean;
  access: CamMic;
  wish: Pick<Wish, 'wanted' | 'choose'>;
  reportCam: (problem: MicProblem) => void;
}

/** Wanted and allowed, yet it did not start. */
const NOT_STARTED: readonly PreviewState[] = ['failed', 'refused'];

/** The step before joining: what the user leaves on, and one's own camera while it shows. */
export function useRoomPreview({ platform, showing, access, wish, reportCam }: PreviewInput) {
  const { answer, ask, askMic, openSettings } = access;
  const { wanted, choose } = wish;
  const allowed = mediaWish(answer, wanted);
  const { view, again } = usePreviewCamera({
    platform,
    open: showing && allowed.cam,
    report: reportCam,
  });
  const stuck = NOT_STARTED.includes(view.state);
  /** As joining would have them: never on while the phone refuses it or it did not start. */
  const on = { ...allowed, cam: allowed.cam && !stuck };
  const refusal = refusalOf(answer, wanted);
  return {
    on,
    refusal,
    openSettings,
    camera: view,
    toggleMic: () => {
      choose({ mic: !on.mic });
      if (answer.mic !== 'granted') void askMic();
    },
    /** One that did not start is off, so its button tries again. */
    toggleCam: () => {
      choose({ cam: !on.cam });
      if (stuck) again();
      if (answer.cam !== 'granted') void ask();
    },
    /** Back in the app, where the phone or another app may have taken the camera meanwhile. */
    revive: () => {
      if (view.state === 'on') again();
    },
    /** The notice's button: what it names is asked for, both in one dialog. */
    allow: () => void (refusal?.devices === 'mic' ? askMic() : ask()),
  };
}
