import { View } from 'react-native';
import { space } from '@ab/mobile-kit';
import { MonthFilter } from '@/finance';
import { LoadState } from '@/sales-money/components/LoadState';
import { WalletCard } from '@/sales-money/wallet/WalletCard';
import type { WalletHeaderProps } from './WalletHeader.types';

/** The month filter waits for the balance: only the server names the current month. */
export function WalletHeader({ earnings, listLoaded, month, onMonth }: WalletHeaderProps) {
  const data = earnings.data;
  if (!data) return listLoaded ? <LoadState status={earnings} empty={false} emptyTitle="" /> : null;
  return (
    <View style={{ gap: space[3] }}>
      <WalletCard wallet={data.wallet} />
      <MonthFilter month={month} latest={data.current_month} onChange={onMonth} />
    </View>
  );
}
