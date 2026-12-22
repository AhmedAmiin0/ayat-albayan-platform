import { t } from '@ab/web-kit';

export const MESSAGES = { tag_name_taken: t.crm.contacts.web.tags.nameTaken };

export const NAME_FIELD = {
  label: t.crm.contacts.web.tags.name,
  required: true,
  maxLength: 60,
  messages: MESSAGES,
} as const;
