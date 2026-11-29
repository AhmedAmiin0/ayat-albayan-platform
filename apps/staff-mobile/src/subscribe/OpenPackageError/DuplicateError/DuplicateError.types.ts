import type { CancelUnpaid } from '@/subscribe/OpenPackageError/CancelUnpaidAction';

export interface DuplicateErrorProps {
  /** The open package the save collided with. */
  id: string;
  onOpen: (id: string) => void;
  /** A card link for this package; absent: no button. */
  onLink?: ((id: string) => void) | undefined;
  cancelUnpaid?: CancelUnpaid | undefined;
}
