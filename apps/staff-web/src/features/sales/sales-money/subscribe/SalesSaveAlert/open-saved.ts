import type { SalesFamilyStudent, SalesMoneySubscriptionView } from '@ab/shared';

/** Opens her open package with this id (a 409 names it) as if just saved: its transfer next. */
export const openSavedOf =
  (students: readonly SalesFamilyStudent[], onSaved: (sub: SalesMoneySubscriptionView) => void) =>
  (id: string): void => {
    students
      .flatMap((s) => s.open)
      .filter((o) => o.id === id)
      .forEach((sub) => {
        onSaved(sub);
      });
  };
