import { Drawer, t } from '@ab/web-kit';
import { AddStep } from './AddStep';
import { StepList } from './StepList';
import { StepPanel } from './StepPanel';
import type { StepsViewProps } from './StepsView.types';
import { stepsViewOf } from './steps-view.helpers';

/** One column of step cards; the chosen step's form beside it, or in a drawer under 768 px. */
export function StepsView(props: StepsViewProps) {
  const v = stepsViewOf(props);
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <div className="grid content-start gap-0 md:col-span-2">
        <AddStep at={{ kind: 'after', key: null }} onAdd={v.add} />
        <StepList steps={v.steps} depth={1} ctx={v.list} />
      </div>
      {!props.narrow && (
        <aside
          aria-label={t.crm.automations.chooseStep}
          className="self-start rounded-md border border-rule p-3 md:sticky md:top-4"
        >
          {v.picked ? (
            <StepPanel step={v.picked} onChange={v.replace} onRemove={v.remove} />
          ) : (
            <p className="text-sm text-ink-3">{t.crm.automations.chooseStep}</p>
          )}
        </aside>
      )}
      {props.narrow && v.picked && (
        <Drawer title={t.crm.automations.steps[v.picked.kind]} onClose={v.close}>
          <StepPanel step={v.picked} onChange={v.replace} onRemove={v.remove} />
        </Drawer>
      )}
    </div>
  );
}
