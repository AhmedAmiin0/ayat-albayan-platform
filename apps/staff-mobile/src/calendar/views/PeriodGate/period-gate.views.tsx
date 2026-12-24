import type { ReactNode } from 'react';
import { ErrorState, Note, t } from '@ab/mobile-kit';
import type { GateKind } from './period-gate.helpers';
import type { PeriodGateProps } from './PeriodGate.types';

/** What a period shows before and after its first answer. */
export const GATE_VIEWS: Record<GateKind, (p: PeriodGateProps) => ReactNode> = {
  ready: (p) => p.children,
  error: (p) => <ErrorState onRetry={() => void p.read.refetch()} />,
  loading: () => <Note>{t.common.loading}</Note>,
};
