import type { FormMessages } from '@ab/client-core';
import { t } from '../../lib/i18n/i18n';

/** The text of each password change code, read when shown so the admins' overrides apply. */
export function passwordMessages(): FormMessages {
  return {
    ...t.account.errors,
    new_required: t.account.mobile.newRequired,
    mismatch: t.account.password.mismatch,
  };
}
