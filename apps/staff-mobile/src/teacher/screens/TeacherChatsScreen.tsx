import { ThreadsList } from '@/inbox/threads-list/ThreadsList';
import { BackButton, Screen } from '@ab/mobile-kit';
import { backWithin } from '@/core/nav/back-within';

/** Opened from a row in More (TabItem.under): back returns there, as Android's (tabListBack). */
const back = () => backWithin('/teacher/more');

/** Teacher mode (R-TCH-03, R-MSG-05): her students' guardians and the academy chat, no leads. */
export function TeacherChatsScreen() {
  return (
    <Screen list>
      <ThreadsList leading={<BackButton onPress={back} />} />
    </Screen>
  );
}
