import type { QueryRead } from '@ab/client-core';
import type { ReactNode } from 'react';

export interface ImportLoadProps {
  /** The read of the import whose id is in the address. */
  read: QueryRead<unknown>;
  /** The read answered 404: there is nothing to retry. */
  gone: boolean;
  /** Back to the upload step, the import id taken out of the address. */
  onRestart: () => void;
  /** The step of the import, once read. */
  children: ReactNode;
}
