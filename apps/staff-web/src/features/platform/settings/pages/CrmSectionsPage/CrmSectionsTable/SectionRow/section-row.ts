import type { CrmSectionState } from '@ab/shared';
import { t, type SwitchWords } from '@ab/web-kit';

const S = t.crmSections.states;

export const TH =
  'border-b border-rule-strong bg-sunk px-3.5 py-2.5 text-start text-xs font-semibold text-ink-2';
export const CELL = 'border-b border-rule px-3.5 py-3 text-start align-middle';

/** A locked channel reads "not connected" whatever its switch; else on / off. */
export const stateWords = (row: CrmSectionState): SwitchWords =>
  row.locked ? { on: S.locked, off: S.locked } : { on: S.on, off: S.off };
