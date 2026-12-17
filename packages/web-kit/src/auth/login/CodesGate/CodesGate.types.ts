import type { AppSide } from '@ab/catalog';
import type { ReactNode } from 'react';

export interface CodesGateProps {
  side?: AppSide;
  fallback: ReactNode;
  children: ReactNode;
}
