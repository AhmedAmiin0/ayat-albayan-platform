import { ScrollX, t } from '@ab/web-kit';
import type { RoleView } from './api';
import { RoleRow } from './RoleRow';

const P = t.permissions.page;
const TH = 'px-3 py-2 text-start text-xs font-semibold text-ink-3';

export function RolesList({
  roles,
  onEdit,
}: {
  roles: readonly RoleView[];
  onEdit: (role: RoleView) => void;
}) {
  return (
    <ScrollX label={P.roles}>
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">{P.roles}</caption>
        <thead>
          <tr className="border-b border-rule">
            <th className={TH}>{P.name}</th>
            <th className={TH}>{P.baseRole}</th>
            <th className={TH}>{P.permissions}</th>
            <th className={TH}>{P.users}</th>
            <th className={TH}>
              <span className="sr-only">{P.edit}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {roles.map((role) => (
            <RoleRow key={role.id} role={role} onEdit={onEdit} />
          ))}
        </tbody>
      </table>
    </ScrollX>
  );
}
