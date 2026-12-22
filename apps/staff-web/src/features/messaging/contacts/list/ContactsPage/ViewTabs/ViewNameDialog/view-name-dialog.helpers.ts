import { t } from '@ab/web-kit';

export const MESSAGES = { view_name_taken: t.crm.contacts.web.list.viewNameTaken };

export const NAME_FIELD = {
  label: t.crm.contacts.web.list.viewName,
  required: true,
  maxLength: 60,
  messages: MESSAGES,
} as const;
