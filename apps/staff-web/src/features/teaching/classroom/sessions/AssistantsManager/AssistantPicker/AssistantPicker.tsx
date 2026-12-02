import { Button, Select, t } from '@ab/web-kit';
import type { AssistantPickerProps } from './AssistantPicker.types';

/** Picks one of the assistants not yet allowed into this student's lessons. */
export function AssistantPicker({ m }: AssistantPickerProps) {
  if (m.allLoaded && m.free.length === 0) {
    return <p className="text-xs text-ink-3">{t.classroom.assistants.noneAvailable}</p>;
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        aria-label={t.classroom.assistants.pick}
        value={m.pick}
        onChange={(e) => m.setPick(e.target.value)}
        className="max-w-64"
      >
        <option value="">{t.classroom.assistants.pick}</option>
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
        {t.classroom.assistants.add}
      </Button>
    </div>
  );
}
