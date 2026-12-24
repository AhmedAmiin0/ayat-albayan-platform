import type { ReactNode } from 'react';
import { ErrorState, Note, t } from '@ab/mobile-kit';
import { gateOf, type GateKind } from './period-gate.helpers';
import type { PeriodGateProps } from './PeriodGate.types';

const VIEWS: Record<GateKind, (p: PeriodGateProps) => ReactNode> = {
  ready: (p) => p.children,
  error: (p) => <ErrorState onRetry={() => void p.read.refetch()} />,
  loading: () => <Note>{t.common.loading}</Note>,
};

/** A week or month before its first answer: loading, or the error with a retry. */
export function PeriodGate(props: PeriodGateProps) {
  const kind = gateOf(props.read);
  return <>{VIEWS[kind](props)}</>;
}
