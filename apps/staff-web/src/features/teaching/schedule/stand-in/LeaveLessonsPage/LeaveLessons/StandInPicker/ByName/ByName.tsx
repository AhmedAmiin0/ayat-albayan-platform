import { Button, Label, QueryState, Select, t } from '@ab/web-kit';
import type { ByNameProps } from './ByName.types';
import { useByName } from './use-by-name';

/** The office may choose any free teacher; the server still says no when it must (docs/81 §5.6). */
export function ByName(props: ByNameProps) {
  const v = useByName(props);
  return (
    <section className="grid gap-2">
      <Label htmlFor={v.fieldId}>{t.hr.standIn.web.picker.byName}</Label>
      <QueryState query={v.names} quiet>
        {(names) => (
          <div className="flex flex-wrap gap-2">
            <Select
              id={v.fieldId}
              aria-describedby={v.hintId}
              value={v.id}
              onChange={v.onChange}
              className="min-w-0 flex-1 basis-48"
            >
              <option value="">{t.hr.standIn.web.picker.nobodyPicked}</option>
              {names.map((teacher) => (
                <option key={teacher.id} value={teacher.id}>
                  {teacher.display_name_ar}
                </option>
              ))}
            </Select>
            <Button variant="secondary" disabled={!v.use} onClick={v.use}>
              {t.hr.standIn.web.picker.use}
            </Button>
          </div>
        )}
      </QueryState>
      <p id={v.hintId} className="text-xs text-ink-2">
        {t.hr.standIn.web.picker.byNameHint}
      </p>
    </section>
  );
}
