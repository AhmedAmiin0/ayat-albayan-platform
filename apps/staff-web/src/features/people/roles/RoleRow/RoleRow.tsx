import { Button, t } from '@ab/web-kit';
import { baseRoleLabel, roleName } from '@/features/people/roles/api';
import type { RoleRowProps } from './RoleRow.types';

export function RoleRow({ role, onEdit }: RoleRowProps) {
  const P = t.permissions.page;
  const TD = 'px-3 py-2 align-middle';
  return (
    <tr className="border-b border-rule last:border-0">
      <td className={TD}>
        <span className="font-semibold text-ink">{roleName(role)}</span>{' '}
        <span className="text-2xs text-ink-3">{role.is_system ? P.system : P.custom}</span>
      </td>
      <td className={TD}>{baseRoleLabel(role.base_role)}</td>
      <td className={`${TD} tabular-nums`}>
        {P.permissionsCount.replace('{n}', String(role.permissions.length))}
      </td>
      <td className={`${TD} tabular-nums`}>{P.usersCount.replace('{n}', String(role.users))}</td>
      <td className={`${TD} text-end`}>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => onEdit(role)}
          aria-label={`${P.edit} ${roleName(role)}`}
        >
          {P.edit}
        </Button>
      </td>
    </tr>
  );
}
