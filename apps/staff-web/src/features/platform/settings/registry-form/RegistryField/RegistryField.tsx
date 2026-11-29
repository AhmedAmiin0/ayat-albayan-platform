import { SETTING_FIELD_OF, settingDef } from '@ab/settings';
import { CheckField } from '@/components/settings/fields/CheckField';
import { settingText } from '@/components/settings/search/setting-text';
import { flag } from '@/features/platform/settings/registry-form/settings-form';
import { ShapeRow } from '@/features/platform/settings/registry-form/ShapeRow';
import { CountRows } from './CountRows';
import { rowExtras } from './RegistryField.helpers';
import type { RegistryFieldProps } from './RegistryField.types';
import { RegistryControl } from './RegistryControl';

/**
 * One registry setting as a row of /admin/settings, its control chosen by type: a switch, a count
 * (with an ON/OFF switch when null means OFF), a list of counts, a code, a time zone or text.
 */
export function RegistryField({ settingKey, state }: RegistryFieldProps) {
  const def = settingDef(settingKey);
  const field = SETTING_FIELD_OF[settingKey];
  const words = settingText(settingKey);
  const extras = rowExtras(settingKey, state, words.label);
  const row = { field, words, extras, state };
  if (def.type === 'json')
    return <ShapeRow settingKey={settingKey} state={state} extras={extras} />;
  if (def.type === 'bool') {
    return (
      <CheckField
        {...extras}
        label={words.label}
        hint={words.hint}
        checked={flag(state.form, field)}
        onChange={(v) => state.set({ [field]: v })}
      />
    );
  }
  if (def.type === 'int' || def.type === 'int_list') return <CountRows {...row} def={def} />;
  return <RegistryControl {...row} def={def} />;
}
