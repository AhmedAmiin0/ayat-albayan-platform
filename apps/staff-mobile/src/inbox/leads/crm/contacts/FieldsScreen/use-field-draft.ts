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

const choiceRow = (choice: string, remove: () => void): ActionRow => ({
  key: choice,
  title: choice,
  actions: [
    {
      key: 'delete',
      label: t.common.delete,
      spoken: W.removeChoice.replace('{name}', choice),
      variant: 'ghost',
      onPress: remove,
    },
  ],
});

/** The form's name, kind and choices; a field being edited keeps its kind. */
export function useFieldDraft() {
  const [editing, setEditing] = useState<CrmField | null>(null);
  const [name, setName] = useState('');
  const [kind, setKind] = useState<CrmFieldKind>('text');
  const [choices, setChoices] = useState<readonly string[]>([]);
  const [choice, setChoice] = useState('');
  const reset = () => {
    setEditing(null);
    setName('');
    setKind('text');
    setChoices([]);
    setChoice('');
  };
  const addChoice = () => {
    const text = choice.trim();
    setChoice('');
    if (text !== '' && !choices.includes(text)) setChoices([...choices, text]);
  };
  return {
    editing,
    name,
    setName,
    kind,
    kindGroups: editing ? [] : [kindGroup(kind, setKind)],
    choices,
    choiceRows: choices.map((c) => choiceRow(c, () => setChoices(choices.filter((x) => x !== c)))),
    choice,
    setChoice,
    addChoice,
    reset,
    load: (field: CrmField) => {
      setEditing(field);
      setName(field.name);
      setKind(field.kind);
      setChoices(field.choices);
    },
  };
}
