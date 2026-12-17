import type { ChannelMessageView, ChannelPage } from '@ab/shared';
import type { MenuOffers } from '@ab/client-core';
import { useState } from 'react';
import { t } from '../../../lib/i18n/i18n';
import type { Held, ThreadBodyProps } from './ThreadBody.types';

/** For a monitor of a closed channel it also says why nobody writes yet. */
const readOnlyText = (page: ChannelPage | undefined): string =>
  page?.open === false
    ? `${t.studentChannel.readOnly} ${t.studentChannel.closedMonitor}`
    : t.studentChannel.readOnly;

export function useThreadBody({ mode, first }: Pick<ThreadBodyProps, 'mode' | 'first'>) {
  const [held, setHeld] = useState<Held>(null);
  const [replyTo, setReplyTo] = useState<ChannelMessageView | null>(null);
  const [readsOf, setReadsOf] = useState<string | null>(null);
  const actions = {
    onHold: (message: ChannelMessageView, offers: MenuOffers) => setHeld({ message, offers }),
    onReply: setReplyTo,
    onReads: (m: ChannelMessageView) => setReadsOf(m.id),
  };
  return {
    held,
    replyTo,
    readsOf,
    actions,
    writes: mode === 'write',
    readOnly: readOnlyText(first),
    menuKey: held ? held.message.id : 'none',
    onReplyDone: () => setReplyTo(null),
    onMenuClose: () => setHeld(null),
    onReadsClose: () => setReadsOf(null),
  };
}
