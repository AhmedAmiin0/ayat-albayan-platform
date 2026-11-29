import type { SettingControl } from './control-props.types';

/** The control's id, described by the hint and the error that show, invalid with an error. */
export function controlProps(id: string, hint?: string, error?: string): SettingControl {
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ');
  return {
    id,
    ...(describedBy ? { 'aria-describedby': describedBy } : {}),
    ...(error ? { 'aria-invalid': true as const } : {}),
  };
}
