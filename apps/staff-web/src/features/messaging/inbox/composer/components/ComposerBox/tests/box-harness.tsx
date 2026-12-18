import { useRef, useState } from 'react';
import { vi } from 'vitest';
import { IconButton, t } from '@ab/web-kit';
import { ComposerBox } from '@/features/messaging/inbox/composer/components/ComposerBox';

export const LABEL = t.inbox.composer.messageLabel;

export const onSubmit = vi.fn();

/** A reply form around the box, its text in state as TextComposer keeps it in the draft store. */
export function Harness({ start = '', busy = false }: { start?: string; busy?: boolean }) {
  const [text, setText] = useState(start);
  const ref = useRef<HTMLTextAreaElement>(null);
  return (
    <form
      id="reply-form"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(text);
      }}
    >
      <ComposerBox
        field={{ label: LABEL, value: text, onChange: (e) => setText(e.target.value) }}
        fieldRef={ref}
        onText={setText}
        tools={<IconButton label={t.inbox.composer.attach}>+</IconButton>}
        send={{ disabled: !text.trim(), busy }}
        formId="reply-form"
        invalid={false}
      />
    </form>
  );
}
