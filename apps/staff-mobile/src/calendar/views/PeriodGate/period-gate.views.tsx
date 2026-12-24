import type { ReactNode } from 'react';
import { ErrorState, Note, t, type ReadState } from '@ab/mobile-kit';
import type { PeriodGateProps } from './PeriodGate.types';

/** What a period shows before and after its first answer. */
export const GATE_VIEWS: Record<ReadState, (p: PeriodGateProps) => ReactNode> = {
  ready: (p) => p.children,
  error: (p) => <ErrorState onRetry={() => void p.read.refetch()} />,
  loading: () => <Note>{t.common.loading}</Note>,
};
