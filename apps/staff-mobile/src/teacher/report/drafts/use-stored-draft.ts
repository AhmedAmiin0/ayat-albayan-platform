import { useEffect, useEffectEvent, useState } from 'react';
import type { z } from 'zod';
import { dropStoredDraft, parseStored, readStoredDraft } from './draft-storage';

interface StoredDraftInput<T> {
  id: string;
  /** A draft restores on open, a sent report when edit opens; else the server's copy shows. */
  enabled: boolean;
  schema: z.ZodType<T>;
  /**
   * The form's current draft body. Its first value is the server's draft: a copy typed against
   * another one is stale and dropped. Once it changed, the teacher's own typing wins.
   */
  body: string;
  restore: (draft: T) => void;
}

type Kept = Awaited<ReturnType<typeof readStoredDraft>>;

/**
 * Both bodies as the server would keep them (the schema trims and blanks): the base kept offline is
 * the text the phone sent, while the reopened form starts from the server's trimmed copy.
 */
const sameDraft = <T>(schema: z.ZodType<T>, a: string, b: string): boolean =>
  JSON.stringify(parseStored(schema, a)) === JSON.stringify(parseStored(schema, b));

/** Puts the body this phone kept for the report back into the form when the card opens. */
export function useStoredDraft<T>(input: StoredDraftInput<T>): void {
  const { id, enabled, schema } = input;
  const [first] = useState(input.body);
  const isStale = (kept: Kept): boolean => kept !== null && !sameDraft(schema, kept.base, first);
  const apply = useEffectEvent((kept: Kept) => {
    if (isStale(kept)) return void dropStoredDraft(id);
    const draft = parseStored(schema, kept?.body ?? null);
    if (draft !== null && input.body === first) input.restore(draft);
  });
  useEffect(() => {
    if (!enabled) return;
    let open = true;
    void readStoredDraft(id).then((kept) => {
      if (open) apply(kept);
    });
    return () => {
      open = false;
    };
  }, [id, enabled, schema]);
}
