import {
  FORWARD_MAX_TARGETS,
  type ForwardResult,
  type MessageView,
  type ThreadView,
} from '@ab/shared';
import { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';
import { t, Button, ErrorLine } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { useChatActions } from '@/inbox/thread/hooks/chat-actions';
import { ForwardRow } from './ForwardRow';
import { ChatPickList } from '@/inbox/thread/pick/ChatPickList';
import {
  chatName,
  contactName,
  forwardNotice,
  selectedLine,
} from '@/inbox/thread/hooks/forward-text';
import { useThreadMode } from '@/inbox/thread/hooks/thread-mode';
import { useForwardMany } from '@/inbox/thread/hooks/use-forward';

const MAX = FORWARD_MAX_TARGETS;

/** Nothing picked yet: up to five may be picked; then how many of five, or that five is all. */
const noteOf = (count: number, full: boolean): string => {
  if (full) return t.inbox.forward.max.replace('{max}', String(MAX));
  if (count === 0) return t.crm.inbox.select.forwardPick.replace('{max}', String(MAX));
  return selectedLine(count, MAX);
};

/** All went: one «forwarded» line; else what went and each skipped chat with why. */
const manyNotice = (results: readonly ForwardResult[], nameOf: (phone: string) => string) =>
  results.every((r) => r.sent)
    ? { text: t.crm.inbox.select.forwarded }
    : forwardNotice(results, nameOf);

interface ForwardPickerProps {
  messages: readonly MessageView[];
  /** The chat it comes from: left out of the list. */
  from: string;
  /** After the server answered: the sheet closes and the chat shows what happened. */
  onDone: () => void;
}

/** A failed post keeps the picks; sending again reuses the same clientRequestId. */
export function ForwardPicker({ messages, from, onDone }: ForwardPickerProps) {
  const { say } = useChatActions();
  const teacher = useThreadMode().kind === 'teacher';
  const [picked, setPicked] = useState<ThreadView[]>([]);
  const forward = useForwardMany();
  const full = picked.length >= MAX;
  const pickedPhones = useMemo(() => new Set(picked.map((p) => p.phone_e164)), [picked]);
  // Stable (functional update): the rows are memo, a tick redraws only the row it changes (and the
  // others' disabled state when the fifth pick fills the list).
  const toggle = useCallback(
    (th: ThreadView) =>
      setPicked((now) =>
        now.some((p) => p.phone_e164 === th.phone_e164)
          ? now.filter((p) => p.phone_e164 !== th.phone_e164)
          : now.length < MAX
            ? [...now, th]
            : now,
      ),
    [],
  );
  const renderItem = useCallback(
    ({ item }: { item: ThreadView }) => {
      const on = pickedPhones.has(item.phone_e164);
      return (
        <ForwardRow
          thread={item}
          checked={on}
          disabled={full && !on}
          onToggle={toggle}
          lockClosed
        />
      );
    },
    [pickedPhones, full, toggle],
  );

  const send = () => {
    const targets = picked.map((p) => p.phone_e164);
    if (!targets.length) return;
    const names = new Map(picked.map((p) => [p.phone_e164, chatName(p, teacher)]));
    const nameOf = (key: string) => names.get(key) ?? contactName(null, key, teacher);
    forward
      .send(messages, targets)
      .then((results) => {
        say(manyNotice(results, nameOf));
        onDone();
      })
      .catch(() => undefined);
  };

  return (
    <View style={{ flex: 1, gap: 8 }}>
      <ChatPickList
        renderItem={renderItem}
        exclude={(th) => th.phone_e164 === from}
        extraData={pickedPhones}
        note={
          <Note>
            {noteOf(picked.length, full)}
          </Note>
        }
      />
      {forward.failed ? <ErrorLine message={t.inbox.forward.error} /> : null}
      <Button
        label={
          forward.pending ? t.inbox.forward.sending : `${t.inbox.forward.send} (${picked.length})`
        }
        accessibilityLabel={`${t.inbox.forward.send} · ${selectedLine(picked.length, MAX)}`}
        busy={forward.pending}
        disabled={!picked.length}
        onPress={send}
      />
    </View>
  );
}
