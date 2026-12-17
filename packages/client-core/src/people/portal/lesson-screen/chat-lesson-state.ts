import { callButtonState } from '../../../messaging/channels';
import { elapsedSince, runningLessonView } from './running-lesson-view';
import type { ChatLessonInput, ChatLessonState } from './lesson-screen.types';

/** The family chat's bar from its two reads and the screen's server-corrected tick. */
export const chatLessonState = ({ running, window, now }: ChatLessonInput): ChatLessonState => ({
  view: runningLessonView({ read: running, elapsedMs: elapsedSince(now, running?.server_now) }),
  button: callButtonState({ window, elapsedMs: elapsedSince(now, window?.server_now) }),
});
