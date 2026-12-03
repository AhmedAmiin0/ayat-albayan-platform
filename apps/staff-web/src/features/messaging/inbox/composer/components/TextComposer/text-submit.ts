import {
  draftGeneration,
  keptFailed,
  setDraft,
} from '@/features/messaging/inbox/composer/lib/draft-store';
import { ownSendGeneration } from '@/features/messaging/inbox/composer/lib/own-send';
import { textSentOf } from '@/features/messaging/inbox/composer/lib/use-text-send';
import type { TextSubmitInput } from './TextComposer.types';

/** A failed send keeps its clientRequestId; only the same text resent reuses it (rule 8). */
export function textSubmit(input: TextSubmitInput): () => void {
  const { phone, draft, links, extras, mutate } = input;
  return () => {
    if (input.blocked) return;
    const gen = { draft: draftGeneration(), own: ownSendGeneration() };
    const body = draft.text.trim();
    const sent = { ...textSentOf(phone, draft, body), ...links, gen, after: extras?.onSubmit?.() };
    setDraft(phone, { text: '', failed: keptFailed(draft.failed) });
    mutate(sent);
  };
}
