import { issueText, type FormMessages } from '@ab/client-core';
import { t } from '@ab/web-kit/lib/i18n/i18n';

/** The text of the first issue in the web's language: the form's own, else the shared one. */
export function formErrorText(errors: readonly unknown[], messages?: FormMessages) {
  return issueText(errors, t.common, messages);
}
