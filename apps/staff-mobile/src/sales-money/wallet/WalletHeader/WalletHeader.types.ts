import type { useMyEarnings } from '@/sales-money/lib/my-api';

export interface WalletHeaderProps {
  earnings: ReturnType<typeof useMyEarnings>;
  listLoaded: boolean;
}
