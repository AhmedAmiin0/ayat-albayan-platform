import { Chevron, ListRow, t, useTheme } from '@ab/mobile-kit';
import { useRolesLink } from './use-roles-link';

/** The settings row that opens the roles and permissions screen. */
export function RolesLink() {
  const { color } = useTheme();
  const v = useRolesLink();
  if (!v.shown) return null;
  return (
    <ListRow
      title={t.permissions.page.title}
      trailing={<Chevron to="next" color={color.ink3} />}
      onPress={v.open}
    />
  );
}
