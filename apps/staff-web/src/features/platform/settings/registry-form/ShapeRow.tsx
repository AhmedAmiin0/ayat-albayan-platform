import { SETTING_FIELD_OF, settingDef, type SettingKey } from '@ab/settings';
import { useId } from 'react';
import { settingText } from '@/components/settings/search/setting-text';
import type { RowExtras } from '@/components/settings/fields/SettingRow';
import { NuqtaGlyph } from '@ab/web-kit';
import { ShapeInput } from '@/features/platform/settings/registry-form/ShapeInput';
import type { SettingsFormState } from './use-settings-form';

interface ShapeRowProps {
  settingKey: SettingKey;
  state: SettingsFormState;
  extras: RowExtras;
}

/** An object setting (contact, consent notice): a box per field, one error for the setting. */
export function ShapeRow({ settingKey, state, extras }: ShapeRowProps) {
  const id = useId();
  const def = settingDef(settingKey);
  const field = SETTING_FIELD_OF[settingKey];
  const words = settingText(settingKey);
  const error = state.errors[field];
  if (def.type !== 'json') return null;
  return (
    <fieldset
      aria-describedby={error ? `${id}-error` : undefined}
      className="grid gap-3 border-b border-rule py-4 last:border-b-0"
    >
      <legend className="float-start mb-1 text-sm font-semibold text-ink">{words.label}</legend>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {words.hint && <p className="text-xs text-ink-3">{words.hint}</p>}
        <span className="flex items-center gap-2">{extras.actions}</span>
      </div>
      {extras.extra}
      <div className="grid gap-3 sm:grid-cols-2">
        {def.shape.map((f) => (
          <ShapeInput
            key={f.name}
            rowId={id}
            field={field}
            shape={f}
            invalid={Boolean(error)}
            state={state}
          />
        ))}
      </div>
      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="flex items-center gap-1.5 text-xs text-danger"
        >
          <NuqtaGlyph shape="struck" />
          <span>{error}</span>
        </p>
      )}
    </fieldset>
  );
}
