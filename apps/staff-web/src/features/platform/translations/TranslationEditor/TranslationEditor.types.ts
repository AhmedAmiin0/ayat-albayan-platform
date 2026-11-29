import type { Locale } from '@ab/core';
import type { TranslationKeyRow } from '@ab/i18n';
import type { SubmitEvent } from 'react';
import type { Drafts } from '@/features/platform/translations/translation-edit';
import type { useOverrideChange } from '@/features/platform/translations/translations.api';

export interface TranslationEditorProps {
  row: TranslationKeyRow;
  onClose: () => void;
  /** After a save or restore: the page's confirmation line. */
  onDone: (message: string) => void;
}

export interface TranslationEditorView {
  formId: string;
  drafts: Drafts;
  setDraft: (locale: Locale, value: string) => void;
  change: ReturnType<typeof useOverrideChange>;
  problems: Partial<Record<Locale, string[]>>;
  tokens: string[];
  submit: (e: SubmitEvent) => void;
  restore: (locale: Locale) => () => void;
}
