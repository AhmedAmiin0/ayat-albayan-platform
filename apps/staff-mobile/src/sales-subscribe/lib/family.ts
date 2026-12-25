import { salesMoneyFamilyCalls } from '@ab/client-core';
import type { SalesFamilyView, SalesMoneySubscriptionView } from '@ab/shared';
import { useQuery, type QueryClient } from '@tanstack/react-query';
import { pathKey, call } from '@ab/mobile-kit';
import { salesKeys } from '@/core/lib/keys';

// GET /sales/money/family?phone (R-ASST-01): HER students in this chat's family, each with the
// packages still owed. Only hers: an empty list means nothing of the family is hers to sell.

const families = salesMoneyFamilyCalls(call);

export function useSalesFamily(phone: string, enabled = true) {
  return useQuery({
    queryKey: salesKeys.family(phone),
    queryFn: () => families.family({ phone }),
    enabled: enabled && phone !== '',
  });
}

/** With sales.renew_any others are listed too (docs/16 row 38); some actions stay hers only. */
export function ownStudents<S extends { mine?: boolean }>(students: readonly S[]): S[] {
  return students.filter((s) => s.mine !== false);
}

/** Every package still owed, over all her students of the family. */
export function openPackages(family: SalesFamilyView | undefined): SalesMoneySubscriptionView[] {
  return family?.students.flatMap((s) => s.open) ?? [];
}

/** The picked package while still owed, else the only one owed, else none yet. */
export function chosenOpen(
  open: readonly SalesMoneySubscriptionView[],
  picked: string | undefined,
): SalesMoneySubscriptionView | undefined {
  return open.find((o) => o.id === picked) ?? (open.length === 1 ? open[0] : undefined);
}

/** The open packages with the one an entry is on, even after it left the family's list. */
export function withHeld(
  open: readonly SalesMoneySubscriptionView[],
  held: SalesMoneySubscriptionView | undefined,
): readonly SalesMoneySubscriptionView[] {
  return held === undefined || open.some((o) => o.id === held.id) ? open : [held, ...open];
}

/** The package she just created, owed in full: listed before the refetch answers. */
export function withOpenPackage(
  family: SalesFamilyView | undefined,
  sub: SalesMoneySubscriptionView,
): SalesFamilyView | undefined {
  if (!family) return family;
  const students = family.students.map((s) =>
    s.id === sub.student.id && !s.open.some((o) => o.id === sub.id)
      ? { ...s, open: [...s.open, sub] }
      : s,
  );
  return { students };
}

/** When the newest list of any chat was read: two chats of one family list the same package. */
export const familiesReadAt = (client: QueryClient): number =>
  Math.max(
    0,
    ...client
      .getQueryCache()
      .findAll({ queryKey: salesKeys.families })
      .map(({ state }) => state.dataUpdatedAt),
  );

/** Whether the list in use was read after the chat's last save: every save makes it old. */
export const familyReadSince = (client: QueryClient, phone: string): boolean =>
  client.getQueryState(salesKeys.family(phone))?.isInvalidated === false;

export function refreshFamily(client: QueryClient, phone: string): void {
  // Of every chat: the other number of the family has a list of its own.
  const lists = { queryKey: salesKeys.families };
  void client.invalidateQueries({ queryKey: pathKey('/threads') });
  // A read begun before the booking would answer the old sums later.
  void client.cancelQueries(lists);
  void client.invalidateQueries(lists);
  void client.refetchQueries({ queryKey: salesKeys.family(phone), type: 'inactive' });
  // The student pages stay mounted under the form and show its package.
  void client.invalidateQueries({ queryKey: pathKey('/sales/students') });
}
