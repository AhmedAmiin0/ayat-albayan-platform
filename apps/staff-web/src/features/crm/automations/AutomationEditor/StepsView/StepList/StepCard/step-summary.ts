import type { AutomationStep, StepKind } from '@ab/shared';
import { t } from '@ab/web-kit';

const w = t.crm.automations;
type Of<K extends StepKind> = Extract<AutomationStep, { kind: K }>;

const SUMMARIES: { [K in StepKind]: (step: Of<K>) => string } = {
  wait: (s) =>
    s.span.kind === 'minutes'
      ? `${s.span.minutes} ${w.minutes}`
      : `${w.untilHour} ${s.span.hour}:00`,
  send: (s) =>
    s.message.kind === 'template' ? `${w.template}: ${s.message.template_key}` : s.message.text,
  condition: (s) => w.conditions[s.test.kind],
  tag: (s) => (s.op === 'add' ? w.add : w.remove),
  assign: (s) => (s.to === 'turn' ? w.assignTurn : w.assignPerson),
  end: () => '',
};

/** The card's one line about what the step does. */
export const stepSummary = (step: AutomationStep): string =>
  (SUMMARIES[step.kind] as (s: AutomationStep) => string)(step);
