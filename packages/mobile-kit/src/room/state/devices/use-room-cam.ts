import { AccessibilityInfo } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { problemAfter, problemOf } from '../../model/mic';
import type { CamMic, MediaAnswer, MicProblem } from '../../model/mic';
import type { RoomClient, RoomSnapshot } from '../../model/room-types';
import type { Wish } from '../wish';
import { useByStaff } from './use-by-staff';
import { useCamCard } from './use-cam-card';
import { useCamLost } from './use-cam-lost';
import { useCamReopen } from './use-cam-reopen';
import { useVisit } from './use-visit';

interface RoomCamInput {
  client: RoomClient;
  snap: Pick<RoomSnapshot, 'camOn' | 'camLost' | 'status'>;
  access: CamMic;
  wish: Pick<Wish, 'press' | 'cameraOn'>;
  /** Without it a check never says that a refusal is over. */
  tellsRefusal: boolean;
  report: (problem: MicProblem | null) => void;
}

type Ports = Pick<RoomCamInput, 'client' | 'access' | 'wish'>;

/**
 * Turned on only once the phone allows it, asked like the microphone: one question at a time. Only
 * an «allow» of that question reaches later lessons; a press alone counts for this visit. Answers
 * why it stayed off: an iPhone refuses only as the camera starts, and never asks twice.
 */
async function openCam({ client, access, wish }: Ports): Promise<MicProblem | null> {
  const asks = access.now().cam !== 'granted';
  if (asks && !(await access.camAllowed())) return problemOf(access.now().cam);
  if (asks) wish.cameraOn();
  else wish.press({ cam: true });
  return problemAfter(await client.setCamera(true));
}

/** The notice goes with its button, so a screen reader is told that it worked. */
const sayOn = () => AccessibilityInfo.announceForAccessibility(t.mobileRoom.cam.on);

/** Its card, its own actions, and who turned it off. */
function useCamState({ client, snap, access, report }: RoomCamInput) {
  const card = useCamCard({ camOn: snap.camOn, answer: access.answer.cam, report });
  useCamLost(snap.camLost, card.lost);
  const staff = useByStaff(snap.camOn, snap.status === 'connected' && !snap.camLost);
  const visit = useVisit(client);
  const close = () => {
    staff.closingSelf();
    void visit.during(() => client.setCamera(false));
  };
  const lost = (problem: MicProblem) => {
    card.hears(problem, false);
    close();
  };
  return { card, staff, visit, close, again: useCamReopen({ client, visit, lost }) };
}

/** One's own camera in the room: its buttons, and why it is off when it should be on. */
export function useRoomCam(input: RoomCamInput) {
  const { client, snap, access, wish, tellsRefusal } = input;
  const { card, staff, visit, close, again } = useCamState(input);
  const turnOn = async (open: () => Promise<MicProblem | null>, pressed: boolean) => {
    staff.clear();
    card.tries();
    const [problem] = await visit.during(open);
    if (problem === undefined) return;
    card.hears(problem, pressed);
    if (pressed && card.camOff && !problem) sayOn();
  };
  const turnCamOn = () => void turnOn(() => openCam(input), true);
  const turnCamOff = () => {
    card.clear();
    wish.press({ cam: false });
    close();
  };
  return {
    controls: {
      camOff: card.camOff,
      camByStaff: staff.byStaff,
      closeStaffNotice: staff.clear,
      switching: again.switching,
      switchCamera: again.switchCamera,
      toggleCam: snap.camOn ? turnCamOff : turnCamOn,
      turnCamOn,
      openCamSettings: access.openSettings,
      closeCamNotice: card.clear,
    },
    revive: again.revive,
    stepBack: card.stepBack,
    /** How it went as the room opened, unless it was turned on by hand since. */
    settle: (problem: MicProblem | null) => {
      if (!client.snapshot().camOn) card.hears(problem, false);
    },
    /** Allowed while the room connected: on after all. */
    openLate: () => {
      wish.cameraOn();
      void turnOn(async () => problemAfter(await client.setCamera(true)), false);
    },
    clear: () => {
      visit.next();
      again.clear();
      staff.clear();
      card.clear();
    },
    /** Allowed since: the notice is over, and the camera waits for its button. */
    recheck: (cam: MediaAnswer) => {
      if (tellsRefusal && cam === 'granted') card.allowed();
    },
  };
}
