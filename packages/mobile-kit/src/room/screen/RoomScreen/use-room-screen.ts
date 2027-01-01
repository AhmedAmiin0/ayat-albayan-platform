import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useElapsed } from '../use-elapsed';
import { useRoomFlow } from '../use-room-flow';
import { useRunningRoom } from '../use-running-room';
import type { RoomPhase } from '../../model/room-phase';
import type { RoomScreenProps } from './RoomScreen.types';

/** The steps with a LiveKit client: a second room over one of them would join twice. */
const RUNNING: readonly RoomPhase['step'][] = ['joining', 'live'];

export function useRoomScreen(props: RoomScreenProps) {
  const insets = useSafeAreaInsets();
  const screen = useRoomFlow(props);
  const { session } = screen;
  useRunningRoom(RUNNING.includes(session.phase.step));
  const elapsed = useElapsed(screen.live ? session.joinedAt : null);
  const live = {
    people: screen.panel.people,
    openPeople: () => screen.openSheet('people'),
    recording: session.snap.recording,
    elapsed,
  };
  return { insets, screen, live };
}
