import { router } from 'expo-router';
import { Chevron, ListRow, t, useTheme } from '@ab/mobile-kit';
import { roleHref } from '@/ops/roles/role-calls';
import { roleName, roleSummary } from '@/ops/roles/role-text';
import type { RoleItemProps } from './RoleItem.types';

export function RoleItem({ role }: RoleItemProps) {
  const { color } = useTheme();
  return (
    <ListRow
      title={roleName(role)}
      subtitle={roleSummary(role)}
      trailing={<Chevron to="next" color={color.ink3} />}
      accessibilityHint={t.permissions.mobile.openHint}
      onPress={() => router.push(roleHref(role.id))}
    />
  );
}
