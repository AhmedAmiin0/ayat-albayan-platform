import type { SalesFamilyStudent } from '@ab/shared';

const onlyChild = (students: readonly SalesFamilyStudent[]) =>
  students.length === 1 ? students[0]?.id : undefined;

/** The picked child (one of hers), else the route's, else the only one, else none yet (''). */
export function childOf(
  students: readonly SalesFamilyStudent[],
  ids: { picked: string | undefined; route: string | undefined },
): string {
  const id = ids.picked ?? ids.route ?? onlyChild(students) ?? '';
  return students.some((s) => s.id === id) ? id : '';
}

/** Renewal only while the picked child is due; a sibling not due gets a new package. */
export const isRenewing = (renew: boolean, child: SalesFamilyStudent | undefined): boolean =>
  renew && (child ? child.renew_due : true);
