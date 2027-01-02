import { userErrors } from '@ab/client-core';
import { t } from '@ab/web-kit';

// The API's `code` → t.users.errors: one mapping in @ab/client-core (docs/27 E3), shared with the mobile app.
export const { userErrorText, historyReferences, tableLabel } = userErrors(() => ({
  errors: t.users.errors,
  needsRight: t.users.needsRight,
  tables: t.users.tables,
}));
