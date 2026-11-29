import { Field, Input, Select, t } from '@ab/web-kit';
import { paidAtDay } from '@/features/finance/payments';
import { REMOVE_CHOICE } from '@/features/people/assistants/students/BulkAssign/BulkDialog/bulk-choice';
import type { BulkFieldsProps } from './BulkFields.types';

/** No choice is preselected, and removal is its own option after the assistants. */
export function BulkFields({ assistants, choice, onChoice, kind, day, onDay }: BulkFieldsProps) {
  const B = t.assistants.brought;
  return (
    <>
      <Field label={B.select}>
        {(p) => (
          <Select {...p} value={choice} onChange={(e) => onChoice(e.target.value)}>
            <option value="" disabled>
              {B.pickPrompt}
            </option>
            {assistants.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
            <option value={REMOVE_CHOICE}>{B.removeOption}</option>
          </Select>
        )}
      </Field>
      {kind === 'assign' && (
        <Field label={B.broughtAt}>
          {(p) => (
            <Input
              {...p}
              type="date"
              dir="ltr"
              max={paidAtDay()}
              value={day}
              onChange={(e) => onDay(e.target.value)}
            />
          )}
        </Field>
      )}
    </>
  );
}
