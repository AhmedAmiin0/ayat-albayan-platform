import type { RingLabel, RingStatus } from '@ab/client-core';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { RingButtonFace, RingButtonProps } from './RingButton.types';

// Read on every draw: an admin's translation override lands after import.
const LABELS: Readonly<Record<RingLabel, () => string>> = {
  toStudent: () => t.lessonCall.button.toStudent,
  toTeacher: () => t.lessonCall.button.toTeacher,
  ringing: () => t.lessonCall.button.ringing,
  limit: () => t.lessonCall.button.limit,
};

const STATUSES: Readonly<Record<RingStatus, (name: string) => string>> = {
  declined: (name) => t.lessonCall.button.declined.replace('{name}', name),
  missed: () => t.lessonCall.button.missed,
  answered: () => t.lessonCall.button.answered,
};

/** The button's words from its face: the outcome names the callee, the help line its count. */
export function ringButtonFace({ view, name, busy }: RingButtonProps): RingButtonFace {
  const label = LABELS[view.label]();
  return {
    label,
    named: t.lessonCall.web.named.replace('{label}', label).replace('{name}', name),
    status: view.status ? STATUSES[view.status](name) : null,
    hint: view.hint ? t.lessonCall.button[view.hint.key].replace('{n}', String(view.hint.n)) : null,
    disabled: !view.enabled || busy === true,
  };
}
