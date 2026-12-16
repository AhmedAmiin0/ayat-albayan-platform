import { AppText, Checkbox, Note, t, type, useTheme } from '@ab/mobile-kit';
import type { GrantRowProps } from './GrantRow.types';

/** One grant; some explain what exactly they show or allow. */
export function GrantRow({ grant, grants, locked, onToggle }: GrantRowProps) {
  const { color } = useTheme();
  const words: Readonly<Record<string, string | undefined>> = t.permissions.items;
  const hints: Readonly<Record<string, string | undefined>> = t.permissions.hints;
  const label = words[grant] ?? grant;
  const hint = hints[grant];
  const look = { fontFamily: type.ui[500], fontSize: type.size.body, color: color.ink };
  return (
    <Checkbox
      inset
      label={label}
      hint={hint}
      checked={grants.includes(grant)}
      disabled={locked}
      onChange={() => onToggle(grant)}
    >
      <AppText style={look}>{label}</AppText>
      {hint ? <Note>{hint}</Note> : null}
    </Checkbox>
  );
}
