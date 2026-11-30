import { LOCALES } from '@ab/core';
import { Button, Dialog, FormAlert, t } from '@ab/web-kit';
import { LocaleTextField } from '@/features/platform/translations/LocaleTextField';
import { editedOnValues, registryHintOf } from '@/features/platform/translations/registry-hints';
import { defaultOf, overrideOf } from '@/features/platform/translations/translation-edit';
import { isEditOnValues } from './edit-on-values';
import type { TranslationEditorProps } from './TranslationEditor.types';
import { useTranslationEditor } from './use-translation-editor';

export function TranslationEditor({ row, onClose, onDone }: TranslationEditorProps) {
  const { formId, drafts, setDraft, change, problems, tokens, submit, restore } =
    useTranslationEditor({ row, onClose, onDone });
  return (
    <Dialog
      wide
      title={t.translations.editKey.replace('{key}', row.key)}
      onClose={onClose}
      hint={t.translations.applyNote}
      actions={
        <>
          <Button type="button" variant="ghost" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" form={formId} disabled={change.isPending}>
            {change.isPending ? t.common.saving : t.translations.save}
          </Button>
        </>
      }
    >
      <form id={formId} className="grid gap-4" onSubmit={submit} noValidate>
        {tokens.length > 0 && (
          <p className="text-sm text-ink-2">
            {t.translations.placeholderHint.replace('{tokens}', tokens.join(' '))}
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          {LOCALES.map((locale) => (
            <LocaleTextField
              key={locale}
              locale={locale}
              value={drafts[locale]}
              onChange={(value) => setDraft(locale, value)}
              original={defaultOf(row, locale)}
              missing={problems[locale]}
              onRestore={overrideOf(row, locale) !== null ? restore(locale) : undefined}
              disabled={change.isPending}
              onValues={editedOnValues(row.key, locale) ? registryHintOf(row.key) : undefined}
            />
          ))}
        </div>
        {change.isError && (
          <FormAlert>
            {isEditOnValues(change.error) ? t.translations.arabicOnValues : t.common.error}
          </FormAlert>
        )}
      </form>
    </Dialog>
  );
}
