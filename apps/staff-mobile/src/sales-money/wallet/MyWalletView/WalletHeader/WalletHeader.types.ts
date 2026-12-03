import type { MyEarnings } from '@ab/money';

export interface WalletHeaderProps {
  earnings: { data: MyEarnings | undefined; isError: boolean; refetch: () => unknown };
  /** The rows arrived, so a failed balance shows its own retry above them. */
  listLoaded: boolean;
  /** `YYYY-MM`, or '' for every month. */
  month: string;
  onMonth: (month: string) => void;
}
