import type { AccountHome } from '@/account/account.types';

export interface StaffSectionProps {
  /** The «More» this account was opened from: its papers sit under the same account. */
  home: AccountHome;
}

export interface StaffSectionView {
  papers: string;
  openPapers: () => void;
}
