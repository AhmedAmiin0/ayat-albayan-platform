import type { PackageLinkChat } from '@/features/sales/sales-money/payment-link/PackageLinkAction';

export interface LinkSaveAlertProps {
  /** The failed link create's error. */
  error: unknown;
  /** The chat the link of an existing package is sent from (the subscribe step's own). */
  chat: PackageLinkChat;
  /** Puts the first allowed day into the form; absent when the user cannot set it. */
  onStartFrom?: ((from: string) => void) | undefined;
  onCancelUnpaid: (id: string) => void;
}
