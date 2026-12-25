import { t } from '@ab/web-kit';
import { AddStep } from '@/features/crm/automations/AutomationEditor/StepsView/AddStep';
import { StepCard } from './StepCard';
import type { StepListProps } from './StepList.types';

/** One list of steps, the rail and «+» after each; a condition's two lists sit indented. */
export function StepList({ steps, depth, ctx }: StepListProps) {
  return (
    <ol className="grid">
      {steps.map((step) => (
        <li key={step.key} className="grid">
          <StepCard
            step={step}
            picked={ctx.pickedKey === step.key}
            problem={ctx.problems.get(step.key)}
            onPick={ctx.onPick}
          />
          {step.kind === 'condition' && (
            <div className="grid gap-1 border-s-2 border-rule ms-8 ps-3">
              <p className="text-xs font-semibold text-ok">{t.crm.automations.yes}</p>
              <AddStep at={{ kind: 'into', key: step.key, branch: 'yes' }} onAdd={ctx.onAdd} />
              <StepList steps={step.yes} depth={depth + 1} ctx={ctx} />
              <p className="text-xs font-semibold text-bad">{t.crm.automations.no}</p>
              <AddStep at={{ kind: 'into', key: step.key, branch: 'no' }} onAdd={ctx.onAdd} />
              <StepList steps={step.no} depth={depth + 1} ctx={ctx} />
            </div>
          )}
          <span aria-hidden className="ms-8 h-3 w-0.5 bg-rule" />
          <AddStep at={{ kind: 'after', key: step.key }} onAdd={ctx.onAdd} />
        </li>
      ))}
    </ol>
  );
}
