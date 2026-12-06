import { useServerNow } from '@ab/client-core';
import { useThreadMode } from '@/inbox/thread/hooks/thread-mode';
import { errorLines } from '@/inbox/composer/use-composer-send';
import type { ComposerProps } from './Composer.types';
import { chatGate } from './chat-gate';
import { useComposerDraft } from './use-composer-draft';
import { useQuoteSheet } from './use-quote-sheet';
import { useTemplatePicker } from './use-template-picker';

export function useComposer({ phone, thread, lessons, student, fresh = false }: ComposerProps) {
  const staff = useThreadMode().kind !== 'teacher';
  const gate = chatGate(thread, useServerNow(), staff);
  const { replies, send, fileError, rowOf } = useComposerDraft(phone, staff);
  const quote = useQuoteSheet({ phone, staff, open: gate.may });
  const picker = useTemplatePicker({
    fresh: fresh && staff,
    lessons,
    contactName: thread?.display_name,
    teacher: gate.teacher,
    sendTemplate: send.sendTemplate,
  });
  const { onQuote } = quote;
  const contact = { thread, student };
  const row = rowOf({ phone, staff, onTemplate: picker.pick, quietTemplate: gate.trying, onQuote });
  return {
    lines: errorLines({ errors: send.errors, fileError, open: gate.may }),
    reopen: {
      phone,
      thread,
      lessons,
      teacher: gate.teacher,
      open: gate.open,
      held: gate.trying,
      onSend: send.sendTemplate,
    },
    may: gate.may,
    panel: { replies, contact, row },
    closed: { known: thread !== null, staff, onTemplate: picker.pick, onQuote },
    sheet: replies.sheet ? { contact, onClose: replies.close, onFill: replies.fill } : null,
    quote: quote.sheet,
    picker: picker.props,
  };
}
