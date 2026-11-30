import { FormAlert, t } from '@ab/web-kit';
import { ForwardList } from '@/features/messaging/inbox/messages/forward/ForwardList';
import type { ForwardBodyProps } from './ForwardBody.types';

/** The chats to pick from, or why none show yet. */
export function ForwardBody({ state, ...list }: ForwardBodyProps) {
  return (
    <>
      {
        {
          loading: <p className="text-sm text-ink-3">{t.inbox.forward.loading}</p>,
          error: <FormAlert>{t.common.error}</FormAlert>,
          empty: <p className="text-sm text-ink-3">{t.inbox.forward.empty}</p>,
          list: <ForwardList {...list} />,
        }[state]
      }
    </>
  );
}
