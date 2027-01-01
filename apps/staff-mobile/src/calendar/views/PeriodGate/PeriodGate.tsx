import { gateOf } from './period-gate.helpers';
import { GATE_VIEWS } from './period-gate.views';
import type { PeriodGateProps } from './PeriodGate.types';

/** A period before its first answer: loading, or the error with a retry. */
export function PeriodGate(props: PeriodGateProps) {
  const kind = gateOf(props.read, { fresh: props.fresh });
  return <>{GATE_VIEWS[kind](props)}</>;
}
