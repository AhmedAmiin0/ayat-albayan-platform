import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { usePublishVersion } from '@/finance/price-lists/hooks';
import { checkDraft, draftOf } from '@/finance/price-lists/price-draft';
import { problemOf } from './new-version-form.helpers';
import type { NewVersionFormProps } from './NewVersionForm.types';

const w = t.mobilePriceLists;
const NO_ERRORS: ReadonlySet<string> = new Set();

/** The copied prices as typed, their check against the table schema, and the asked publish. */
export function useNewVersionForm({ current, onPublished }: NewVersionFormProps) {
  const [draft, setDraft] = useState(() => draftOf(current.data));
  const [note, setNote] = useState('');
  const [asking, setAsking] = useState(false);
  const publish = usePublishVersion();
  const check = checkDraft(current.data, draft);
  const next = String(current.version + 1);
  const confirm = () => {
    setAsking(false);
    if (!check.ok) return;
    publish.mutate({ data: check.table, note }, { onSuccess: onPublished });
  };
  return {
    draft,
    note,
    setNote,
    asking,
    invalid: check.ok ? NO_ERRORS : check.invalid,
    problem: problemOf(check, current.data),
    hint: w.newHint.replace('{n}', String(current.version)),
    question: w.confirm.replace('{n}', next),
    busy: publish.isPending,
    failed: publish.isError,
    setPrice: (key: string, text: string) => setDraft((d) => ({ ...d, [key]: text })),
    ask: () => setAsking(true),
    stopAsking: () => setAsking(false),
    confirm,
  };
}
