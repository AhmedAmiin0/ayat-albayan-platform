import { Button, Select, t } from '@ab/web-kit';
import type { AssistantPickerProps } from './AssistantPicker.types';

const ta = t.classroom.assistants;

/** Picks one of the assistants not yet allowed into this student's lessons. */
export function AssistantPicker({ m }: AssistantPickerProps) {
  if (m.allLoaded && m.free.length === 0) {
    return <p className="text-xs text-ink-3">{ta.noneAvailable}</p>;
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        aria-label={ta.pick}
        value={m.pick}
        onChange={(e) => m.setPick(e.target.value)}
        className="max-w-64"
      >
        <option value="">{ta.pick}</option>
        {m.free.map((a) => (
          <option key={a.profile_id} value={a.profile_id}>
            {a.full_name}
          </option>
        ))}
      </Select>
      <Button
        type="button"
        variant="secondary"
        disabled={!m.pick || m.adding}
        onClick={m.addPicked}
      >
        {ta.add}
      </Button>
    </div>
  );
}
