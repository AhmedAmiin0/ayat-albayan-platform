import { Select, t } from '@ab/web-kit';
import { roleName } from '@/features/people/roles/api';
import type { UserRoleRowProps } from './UserRoleRow.types';

const P = t.permissions.page;

export function UserRoleRow({ user, choices, disabled, onRole }: UserRoleRowProps) {
  return (
    <tr className="border-b border-rule last:border-0">
      <td className="px-3 py-2 font-semibold text-ink">{user.full_name}</td>
      <td className="px-3 py-2">
        <Select
          aria-label={`${P.role}: ${user.full_name}`}
          value={user.role_id}
          disabled={disabled}
          onChange={(e) => onRole(e.target.value)}
          className="max-w-64"
        >
          {choices.map((r) => (
            <option key={r.id} value={r.id}>
              {roleName(r)}
            </option>
          ))}
        </Select>
      </td>
    </tr>
  );
}
