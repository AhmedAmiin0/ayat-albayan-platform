import type { ThreadView } from '@ab/shared';
import { formatPhone } from '@ab/core';
import { router } from 'expo-router';
import { memo, useCallback } from 'react';
import { inTree, type TreeBase } from '@/core/nav/tree-base';
import { Avatar, ltr } from '@ab/mobile-kit';
import { kindLabel, shownName } from '@/inbox/shared/format';
import { useComposerDraft } from '@/inbox/composer/draft-store';
import { ThreadTime, TurnBadge } from './ThreadTrailing';
import { AvatarRing, ChatRow, DeadlineChip, ThreadPreview, ringHint } from './row';
import { useCompactList } from './density';
import { threadLink, type ThreadMode } from '@/inbox/thread/hooks/thread-mode';

interface ThreadRowProps {
  thread: ThreadView;
  /** A teacher's list: the chat's kind when it has no name, never the phone. */
  teacher: boolean;
  /** Stable (useCallback): opens the thread by its phone. */
  onOpen: (phone: string) => void;
  /** The list's one clock (useToday): a new Date only at midnight, so the day words switch then. */
  now: Date;
}

/** Memoized: structural sharing hands unchanged threads the same object, so one row redraws. */
const ThreadRow = memo(function ThreadRow({ thread: th, teacher, onOpen, now }: ThreadRowProps) {
  const draft = useComposerDraft(th.phone_e164);
  const compact = useCompactList();
  const open = useCallback(() => onOpen(th.phone_e164), [onOpen, th.phone_e164]);
  const name = shownName(th.display_name, teacher);
  return (
    <ChatRow
      leading={
        <AvatarRing ring={th.ring}>
          <Avatar name={name ?? ''} id={th.phone_e164} size={compact ? 'md' : undefined} decorative />
        </AvatarRing>
      }
      title={name ?? (teacher ? kindLabel(th) : ltr(formatPhone(th.phone_e164)))}
      titleLtr={!name && !teacher}
      time={<ThreadTime thread={th} now={now} />}
      preview={<ThreadPreview thread={th} draft={draft} />}
      badge={
        <>
          <DeadlineChip thread={th} />
          <TurnBadge thread={th} />
        </>
      }
      compact={compact}
      hint={ringHint(th.ring)}
      onPress={open}
    />
  );
});

/** Stable until mode, tree or day changes so polls and minute ticks redraw no unchanged row. */
export function useThreadRow(mode: ThreadMode, base: TreeBase, now: Date) {
  const teacher = mode.kind === 'teacher';
  const open = useCallback(
    (phone: string) => router.push(inTree(base, threadLink(phone, mode))),
    [base, mode],
  );
  return useCallback(
    ({ item }: { item: ThreadView }) => (
      <ThreadRow thread={item} teacher={teacher} onOpen={open} now={now} />
    ),
    [teacher, open, now],
  );
}
