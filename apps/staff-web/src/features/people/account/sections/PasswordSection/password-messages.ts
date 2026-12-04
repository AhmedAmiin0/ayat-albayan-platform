import type { FormMessages } from '@ab/client-core';
import { t } from '@ab/web-kit';

/** The text of each password change code, read when shown so the admins' overrides apply. */
export function passwordMessages(): FormMessages {
  return {
    ...t.account.errors,
    new_required: t.account.web.newPasswordRequired,
    mismatch: t.account.password.mismatch,
  };
}
