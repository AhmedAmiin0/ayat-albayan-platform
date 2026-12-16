import { AppText, Checkbox, Note, type, useTheme } from '@ab/mobile-kit';
import { grantText } from '@/ops/roles/role-text';
import type { GrantRowProps } from './GrantRow.types';

/** One grant; some explain what exactly they show or allow. */
export function GrantRow({ grant, grants, locked, onToggle }: GrantRowProps) {
  const { color } = useTheme();
  const { label, hint } = grantText(grant);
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
