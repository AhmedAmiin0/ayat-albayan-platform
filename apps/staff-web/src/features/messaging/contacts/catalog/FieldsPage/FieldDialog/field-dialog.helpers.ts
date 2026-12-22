import { t } from '@ab/web-kit';

export const MESSAGES = {
  choices_kind: t.crm.contacts.web.fields.choices_kind,
  choices_repeat: t.crm.contacts.web.fields.choices_repeat,
  field_name_taken: t.crm.contacts.web.fields.nameTaken,
};

export const TEXT_FIELDS = {
  name: {
    label: t.crm.contacts.web.fields.name,
    required: true,
    maxLength: 60,
    messages: MESSAGES,
  },
  choices: {
    label: t.crm.contacts.web.fields.choices,
    hint: t.crm.contacts.web.fields.choicesHint,
    messages: MESSAGES,
  },
} as const;
