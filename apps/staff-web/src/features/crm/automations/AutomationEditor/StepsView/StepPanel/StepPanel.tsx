import { Button, t } from '@ab/web-kit';
import { AssignFields } from './AssignFields';
import { ConditionFields } from './ConditionFields';
import { SendFields } from './SendFields';
import type { StepPanelProps } from './StepPanel.types';
import { TagFields } from './TagFields';
import { WaitFields } from './WaitFields';

/** The chosen step's form; a change edits the draft at once (kept by the save button). */
export function StepPanel({ step, onChange, onRemove }: StepPanelProps) {
  return (
    <div className="grid gap-3">
      <h3 className="font-semibold">{t.crm.automations.steps[step.kind]}</h3>
      {step.kind === 'wait' && <WaitFields step={step} onChange={onChange} />}
      {step.kind === 'send' && <SendFields step={step} onChange={onChange} />}
      {step.kind === 'condition' && <ConditionFields step={step} onChange={onChange} />}
      {step.kind === 'tag' && <TagFields step={step} onChange={onChange} />}
      {step.kind === 'assign' && <AssignFields step={step} onChange={onChange} />}
      <Button variant="danger-quiet" onClick={onRemove} className="justify-self-start">
        {t.crm.automations.removeStep}
      </Button>
    </div>
  );
}
