import type { CrmField, CrmFieldCreate, CrmFieldPatch } from '@ab/shared';
import { t } from '@ab/web-kit';
import type { FieldValues } from './FieldDialog.types';

const W = t.crm.contacts.web.fields;

export const MESSAGES = {
  choices_kind: W.choices_kind,
  choices_repeat: W.choices_repeat,
  field_name_taken: W.nameTaken,
  choices_removed: t.crm.contacts.common.errors.choices_removed,
};

export const TEXT_FIELDS = {
  name: { label: W.name, required: true, maxLength: 60, messages: MESSAGES },
  choices: { label: W.choices, hint: W.choicesHint, messages: MESSAGES },
  newChoices: { label: W.newChoices, hint: W.choicesHint, messages: MESSAGES },
} as const;

const SPLIT = /[,،\n]/;

const choicesOf = (text: string) =>
  text
    .split(SPLIT)
    .map((c) => c.trim())
    .filter((c) => c !== '');

/** A new field starts empty; an existing one with its name and no new choices typed yet. */
export const startOf = (field: CrmField | null): FieldValues => ({
  name: field?.name ?? '',
  kind: field?.kind ?? 'text',
  choices: '',
});

/** A choice field's choices: the saved ones first (never removed), then the new ones typed. */
export const typedChoices = (v: FieldValues, saved: readonly string[]): string[] =>
  v.kind === 'choice' ? [...saved, ...choicesOf(v.choices)] : [];

/** The form state's selector: the choices show only for a choice field. */
export const isChoiceKind = (s: { values: FieldValues }): boolean => s.values.kind === 'choice';

/** A rename sends `choices` only for a choice field (review 2.20). */
export const fieldPatch = (body: CrmFieldCreate): CrmFieldPatch =>
  body.kind === 'choice' ? { name: body.name, choices: body.choices } : { name: body.name };
