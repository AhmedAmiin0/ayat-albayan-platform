import { Amount } from '@/features/finance/subscriptions';
import type { AmountCellProps } from './AmountCell.types';

/** The charged amount; a converted link shows what the family was quoted under it. */
export function AmountCell({ link }: AmountCellProps) {
  const { original } = link;
  return (
    <>
      <Amount amount={link.amount} currency={link.currency} className="font-semibold" />
      {original && (
        <span className="block text-xs text-ink-3">
          <Amount amount={original.amount} currency={original.currency} />
        </span>
      )}
    </>
  );
}
