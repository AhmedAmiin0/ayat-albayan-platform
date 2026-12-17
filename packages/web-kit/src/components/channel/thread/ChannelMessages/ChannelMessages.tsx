import type { ChannelPage } from '@ab/shared';
import { Fragment } from 'react';
import { EmptyState } from '@ab/web-kit/components/ui/display/empty-state';
import { Button } from '@ab/web-kit/components/ui/form/Button';
import {
  answeredRequestIds,
  threadMessages,
  type ChannelCardActions,
  type ChannelRef,
} from '@ab/client-core';
import { ChannelBubble } from '@ab/web-kit/components/channel/ChannelBubble';
import { ChannelCardRow } from '@ab/web-kit/components/channel/thread/ChannelCardRow';
import { threadAttrs } from '@ab/web-kit/components/channel/bubble/jump';
import { DayChip } from '@ab/web-kit/components/channel/rows/DayChip';
import { UnreadBand } from '@ab/web-kit/components/channel/rows/UnreadBand';
import { useThreadRows } from '@ab/web-kit/components/channel/rows/use-thread-rows';
import { t } from '@ab/web-kit/lib/i18n/i18n';

interface Props {
  pages: readonly ChannelPage[];
  refs: ChannelRef;
  tz: string;
  now: Date;
  /** This viewer's mode: only a writer is told how to start, only it is offered edits. */
  mode: 'write' | 'read';
  older: { has: boolean; loading: boolean; load: () => void };
  /** This viewer's card buttons; absent: none. */
  cards?: ChannelCardActions | undefined;
}

/** Keys come from client_id so my pending row becomes the stored message without fading twice. */
export function ChannelMessages({ pages, refs, tz, now, mode, older, cards }: Props) {
  const rows = useThreadRows({ pages, tz, now, more: older.has });
  const answered = answeredRequestIds(threadMessages(pages));
  return (
    <>
      {older.has && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="justify-self-center"
          disabled={older.loading}
          onClick={older.load}
        >
          {t.studentChannel.older}
        </Button>
      )}
      {rows.length === 0 ? (
        <EmptyState title={t.studentChannel.empty}>
          {mode === 'write' ? t.studentChannel.emptyHint : undefined}
        </EmptyState>
      ) : (
        <ol {...threadAttrs} className="grid gap-1.5">
          {rows.map(({ message: m, opensDay, dayText, unread, followUp, arrived }) => (
            <Fragment key={m.client_id ?? m.id}>
              {opensDay && <DayChip text={dayText} />}
              {unread !== null && <UnreadBand count={unread} />}
              {m.card ? (
                <ChannelCardRow {...{ message: m, card: m.card, tz, now, cards, answered }} />
              ) : (
                <ChannelBubble {...{ message: m, tz, refs, now, mode, followUp, arrived }} />
              )}
            </Fragment>
          ))}
        </ol>
      )}
    </>
  );
}
