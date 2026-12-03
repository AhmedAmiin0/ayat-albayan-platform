import { Field, FormAlert, Input, t } from '@ab/web-kit';
import type { ClashPanelProps } from './ClashPanel.types';
import { useClashPanel } from './use-clash-panel';

/** A 409 clash: the admin may start anyway with a reason. */
export function ClashPanel(props: ClashPanelProps) {
  const { lines } = useClashPanel(props);
  return (
    <div className="grid gap-2">
      <FormAlert>{t.meetings.conflict}</FormAlert>
      <ul className="grid gap-1 text-sm text-ink-2">
        {lines.map((l) => (
          <li key={l.key}>{l.text}</li>
        ))}
      </ul>
      <Field
        label={t.meetings.overrideReason}
        required
        {...(props.reasonMissing && { error: t.common.required })}
      >
        {(p) => (
          <Input {...p} value={props.reason} onChange={(e) => props.onReason(e.target.value)} />
        )}
      </Field>
    </div>
  );
}
