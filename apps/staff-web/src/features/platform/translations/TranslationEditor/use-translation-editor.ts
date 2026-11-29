import type { Locale } from '@ab/core';
import { placeholderTokens } from '@ab/i18n';
import { t } from '@ab/web-kit';
import { useId, useState, type SubmitEvent } from 'react';
import {
  changesFor,
  draftProblems,
  draftsOf,
  type Drafts,
} from '@/features/platform/translations/translation-edit';
import { useOverrideChange } from '@/features/platform/translations/translations.api';
import type { TranslationEditorProps, TranslationEditorView } from './TranslationEditor.types';

export function useTranslationEditor({
  row,
  onClose,
  onDone,
}: TranslationEditorProps): TranslationEditorView {
  const formId = useId();
  const [drafts, setDrafts] = useState<Drafts>(() => draftsOf(row));
  const change = useOverrideChange();
  const problems = draftProblems(row, drafts);
  const done = (message: string) => () => {
    onDone(message);
    onClose();
  };
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const changes = changesFor(row, drafts);
    if (Object.keys(problems).length > 0) return;
    if (changes.length === 0) {
      onClose();
      return;
    }
    change.mutate(changes, { onSuccess: done(t.translations.saved) });
  };
  const restore = (locale: Locale) => () =>
    change.mutate([{ locale, key: row.key, value: null }], {
      onSuccess: done(t.translations.restored),
    });
  const setDraft = (locale: Locale, value: string) => setDrafts((d) => ({ ...d, [locale]: value }));
  const tokens = placeholderTokens(row.ar);
  return { formId, drafts, setDraft, change, problems, tokens, submit, restore };
}
