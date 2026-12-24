import { CRM_FIELD_KINDS, crmFieldKindSchema, type CrmField, type CrmFieldKind } from '@ab/shared';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import type { ActionRow } from '@/inbox/leads/crm/contacts/parts/ActionRows/ActionRows.types';
import type { PillGroup } from '@/inbox/leads/crm/contacts/parts/PillGroups/PillGroups.types';

const KIND_PILLS = CRM_FIELD_KINDS.map((kind) => ({
  value: kind,
  label: t.crm.contacts.common.fieldKinds[kind],
}));

const W = t.crm.contacts.phone.fieldsScreen;

/** The kind, picked once: a field never changes kind. */
const kindGroup = (kind: CrmFieldKind, set: (kind: CrmFieldKind) => void): PillGroup => ({
  key: 'kind',
  label: W.kind,
  items: KIND_PILLS,
  value: kind,
  onChange: (v) => set(crmFieldKindSchema.safeParse(v).data ?? 'text'),
});

/** A saved choice names stored values, so only a new one has a delete button. */
const choiceRow = (choice: string, remove: (() => void) | null): ActionRow => ({
  key: choice,
  title: choice,
  actions:
    remove === null
      ? []
      : [
          {
            key: 'delete',
            label: t.common.delete,
            spoken: W.removeChoice.replace('{name}', choice),
            variant: 'ghost',
            onPress: remove,
          },
        ],
});

const withTyped = (choices: readonly string[], typed: string): string[] => {
  const text = typed.trim();
  return text === '' || choices.includes(text) ? [...choices] : [...choices, text];
};

/** The form's name, kind and choices; a field being edited keeps its kind and saved choices. */
export function useFieldDraft() {
  const [editing, setEditing] = useState<CrmField | null>(null);
  const [name, setName] = useState('');
  const [kind, setKind] = useState<CrmFieldKind>('text');
  const [choices, setChoices] = useState<readonly string[]>([]);
  const [choice, setChoice] = useState('');
  const saved = editing?.choices ?? [];
  const removable = (c: string) =>
    saved.includes(c) ? null : () => setChoices(choices.filter((x) => x !== c));
  return {
    editing,
    name,
    setName,
    kind,
    kindGroups: editing ? [] : [kindGroup(kind, setKind)],
    savedNote: kind === 'choice' && saved.length > 0 ? W.savedChoices : null,
    choiceRows: choices.map((c) => choiceRow(c, removable(c))),
    choice,
    setChoice,
    addChoice: () => {
      setChoices(withTyped(choices, choice));
      setChoice('');
    },
    /** A choice field's list, a choice typed but not added included; none for other kinds. */
    listed: () => (kind === 'choice' ? withTyped(choices, choice) : []),
    /** A rename sends choices only for a choice field. */
    sent: () => (kind === 'choice' ? { choices: withTyped(choices, choice) } : {}),
    reset: () => {
      setEditing(null);
      setName('');
      setKind('text');
      setChoices([]);
      setChoice('');
    },
    load: (field: CrmField) => {
      setEditing(field);
      setName(field.name);
      setKind(field.kind);
      setChoices(field.choices);
      setChoice('');
    },
  };
}
