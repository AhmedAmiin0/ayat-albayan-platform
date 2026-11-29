import { CheckField } from '@/components/settings/fields/CheckField';
import { NumberField } from '@/components/settings/fields/NumberField';
import { flag, onKey, str } from '@/features/platform/settings/registry-form/settings-form';
import type { CountRowsProps } from './CountRows.types';

/** A count or a list of counts; a nullable count adds its ON/OFF switch, which holds the extras. */
export function CountRows({ def, field, words, extras, state }: CountRowsProps) {
  const on = def.type === 'int' && def.nullable ? flag(state.form, onKey(field)) : null;
  const switched = on !== null;
  return (
    <>
      {switched && (
        <CheckField
          {...extras}
          label={words.toggle ?? words.label}
          hint={words.toggleHint}
          checked={on}
          onChange={(v) => state.set({ [onKey(field)]: v })}
        />
      )}
      <NumberField
        {...(switched ? {} : extras)}
        list={def.type === 'int_list'}
        label={words.label}
        hint={words.hint}
        disabled={on === false}
        value={str(state.form, field)}
        error={state.errors[field]}
        onChange={(v) => state.set({ [field]: v })}
      />
    </>
  );
}
