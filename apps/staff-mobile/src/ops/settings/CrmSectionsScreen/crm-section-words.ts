import { apiErrorCode } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import {
  crmSectionErrorSchema,
  crmSectionsOn,
  type CrmSectionState,
  type CrmSectionsView,
} from '@ab/shared';

type StateWord = keyof typeof t.crmSections.states;

/** Locked first (it cannot be changed), then the switch itself. */
const STATE_RULES: readonly (readonly [(s: CrmSectionState) => boolean, StateWord])[] = [
  [(s) => s.locked, 'locked'],
  [(s) => s.on, 'on'],
];

export function crmStateWord(state: CrmSectionState): string {
  const word = STATE_RULES.find(([applies]) => applies(state))?.[1] ?? 'off';
  return t.crmSections.states[word];
}

export function crmSummary(view: CrmSectionsView): string {
  const { on, total } = crmSectionsOn(view);
  if (on === 0) return t.crmSections.summaryNone;
  return t.crmSections.summarySome.replace('{count}', String(on)).replace('{total}', String(total));
}

export function crmErrorText(error: unknown): string {
  const code = crmSectionErrorSchema.safeParse(apiErrorCode(error));
  return code.success ? t.crmSections.errors[code.data] : t.crmSections.saveError;
}
