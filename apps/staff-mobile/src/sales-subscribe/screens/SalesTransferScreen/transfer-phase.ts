import type { SalesFamilyView, SalesMoneySubscriptionView } from '@ab/shared';
import { cancelOffered } from '@ab/money';
import type { Booking } from '@/sales-subscribe/lib/transfer-entries.types';
import type { TransferPhase } from './SalesTransferScreen.types';

type Package = SalesMoneySubscriptionView;

interface FamilyRead {
  data: SalesFamilyView | undefined;
  isError: boolean;
  /** The package on the screen has an entry. */
  entered: boolean;
  packages: readonly Package[];
  done: Booking | undefined;
}

/** In this order: an older list stays usable only under an entry; an error page would lose it. */
const PHASES: readonly { phase: TransferPhase; holds: (read: FamilyRead) => boolean }[] = [
  { phase: 'done', holds: (read) => read.done !== undefined },
  { phase: 'failed', holds: (read) => read.isError && !read.entered },
  { phase: 'loading', holds: (read) => read.data === undefined },
  { phase: 'nothing', holds: (read) => read.packages.length === 0 },
];

export const transferPhase = (read: FamilyRead): TransferPhase =>
  PHASES.find(({ holds }) => holds(read))?.phase ?? 'owed';

export const listed = (packages: readonly Package[], id: string | undefined): boolean =>
  packages.some((p) => p.id === id);

/** What the family's list says of the package on the screen. */
export function standing(
  open: readonly Package[],
  at: { sub: Package | undefined; bind: { phone?: string } },
): { gone: boolean; cancellable: boolean } {
  if (!at.sub) return { gone: false, cancellable: false };
  const gone = !listed(open, at.sub.id);
  return { gone, cancellable: !gone && !at.bind.phone && cancelOffered(at.sub) };
}
