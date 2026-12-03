import { Field, Select, t } from '@ab/web-kit';
import type { TemplatePickProps } from './TemplatePick.types';

const NAMES: Record<string, string | undefined> = t.templates.names;

export function TemplatePick({ value, approved, onPick }: TemplatePickProps) {
  return (
    <Field label={t.inbox.composer.chooseTemplate}>
      {(p) => (
        <Select
          {...p}
          value={value}
          onChange={(e) => onPick(e.target.value)}
          disabled={approved.length === 0}
        >
          <option value="">—</option>
          {approved.map((x) => (
            <option key={x.key} value={x.key}>
              {NAMES[x.key] ?? x.key}
            </option>
          ))}
        </Select>
      )}
    </Field>
  );
}
