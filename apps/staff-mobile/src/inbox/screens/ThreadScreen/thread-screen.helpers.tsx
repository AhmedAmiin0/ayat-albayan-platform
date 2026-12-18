import type { ThreadView } from '@ab/shared';
import { Avatar } from '@ab/mobile-kit';
import { shownName } from '@/inbox/shared/format';
import { isOwnThread, type ThreadMode } from '@/inbox/thread/hooks/thread-mode';

/** The phone icon: only on a loaded chat (no flash), never in a teacher's own chat (docs/28). */
export const callable = (mode: ThreadMode, thread: ThreadView | null): boolean =>
  thread !== null && !isOwnThread(mode, thread);

/** The contact's initials (contacts never carry a photo), toned by the number as in the list. */
export const contactAvatar = (thread: ThreadView | null, phone: string, teacher: boolean) => (
  <Avatar name={shownName(thread?.display_name, teacher) ?? ''} id={phone} decorative />
);
