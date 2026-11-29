import type { CancelUnpaid } from '@/subscribe/OpenPackageError/CancelUnpaidAction';

export interface DuplicateErrorProps {
  /** The open package the save collided with. */
  id: string;
  onOpen: (id: string) => void;
  cancelUnpaid?: CancelUnpaid | undefined;
}
