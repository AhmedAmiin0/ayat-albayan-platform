import { LoadState } from '@/sales-money/components/LoadState';
import { WalletCard } from '@/sales-money/wallet/WalletCard';
import type { WalletHeaderProps } from './WalletHeader.types';

/** The balance card; until it loads, its own load state shows only once the entries are in. */
export function WalletHeader({ earnings, listLoaded }: WalletHeaderProps) {
  if (earnings.data) return <WalletCard wallet={earnings.data.wallet} />;
  return listLoaded ? <LoadState status={earnings} empty={false} emptyTitle="" /> : null;
}
