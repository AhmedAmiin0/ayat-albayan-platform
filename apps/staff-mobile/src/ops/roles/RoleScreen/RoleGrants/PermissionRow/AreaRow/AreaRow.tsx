import { AppText, Checkbox, Note, t, type, useTheme } from '@ab/mobile-kit';
import { areaFull } from '@/ops/roles/role-grants';
import { areaTitle } from '@/ops/roles/role-text';
import type { AreaRowProps } from './AreaRow.types';

/** The area's heading; the whole row is its «select all» (clears it when all are held). */
export function AreaRow({ area, keys, grants, locked, onToggleArea }: AreaRowProps) {
  const { color } = useTheme();
  const title = areaTitle(area);
  const look = { fontFamily: type.ui[700], fontSize: type.size.base, color: color.ink };
  return (
    <Checkbox
      inset
      label={`${t.permissions.page.selectAll}: ${title}`}
      checked={areaFull(grants, keys)}
      disabled={locked}
      onChange={() => onToggleArea(keys)}
    >
      <AppText accessibilityRole="header" style={look}>
        {title}
      </AppText>
      <Note>{t.permissions.page.selectAll}</Note>
    </Checkbox>
  );
}
