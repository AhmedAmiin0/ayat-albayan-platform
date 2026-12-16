import type { ReactNode } from 'react';

export interface LinkGateProps {
  /** The linked screen, mounted only once someone is signed in. */
  children: ReactNode;
}
