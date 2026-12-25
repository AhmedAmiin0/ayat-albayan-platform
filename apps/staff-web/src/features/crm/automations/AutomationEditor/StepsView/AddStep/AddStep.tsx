import { Label, Select, t } from '@ab/web-kit';
import type { AddStepProps } from './AddStep.types';
import { useAddStep } from './use-add-step';

/** The «+» on the rail: a step kind picked here is inserted at this place. */
export function AddStep(props: AddStepProps) {
  const v = useAddStep(props);
  return (
    <div className="flex min-h-11 items-center gap-2 ps-5">
      <Label htmlFor={v.id} className="sr-only">
        {t.crm.automations.addStep}
      </Label>
      <Select id={v.id} value="" onChange={v.onPick} className="w-auto min-h-11 text-xs">
        <option value="">{`+ ${t.crm.automations.addStep}`}</option>
        {v.kinds.map((k) => (
          <option key={k.value} value={k.value}>
            {k.label}
          </option>
        ))}
      </Select>
    </div>
  );
}
