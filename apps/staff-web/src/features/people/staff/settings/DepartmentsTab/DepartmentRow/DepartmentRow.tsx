import { counted } from '@ab/core';
import { Icon, IconButton, Pill, t } from '@ab/web-kit';
import { CELL, PHONE_LABEL } from '@/features/people/staff/StaffTable';
import { IconTile } from '@/features/people/staff/settings/IconTile';
import type { DepartmentRowProps } from './DepartmentRow.types';
import { Faces } from './Faces';
import { Leader } from './Leader';

export function DepartmentRow({ department, onEdit }: DepartmentRowProps) {
  const G = t.hr.departments;
  const { name, people, faces, active } = department;
  return (
    <tr>
      <td className={`${CELL} max-sm:order-1 max-sm:min-w-0 max-sm:flex-1`}>
        <span className="flex items-center gap-3">
          <IconTile name="users" tone={active ? 'soft' : 'quiet'} />
          <span className="min-w-0 font-semibold wrap-anywhere">{name}</span>
          {!active && <Pill tone="neutral">{G.off}</Pill>}
        </span>
      </td>
      <td className={`${CELL} max-sm:order-3 max-sm:basis-full`}>
        <span className="flex flex-wrap items-center gap-2">
          <span aria-hidden="true" className={PHONE_LABEL}>
            {G.columns.leader}
          </span>
          <Leader department={department} onChoose={onEdit} />
        </span>
      </td>
      <td className={`${CELL} max-sm:order-4 max-sm:basis-full max-sm:mt-1`}>
        <span className="flex flex-wrap items-center gap-2 text-ink-2 tabular-nums">
          <Faces people={faces} />
          {people === 0 ? G.nobody : counted(G.people, people)}
        </span>
      </td>
      <td className={`${CELL} text-end max-sm:order-2`}>
        {onEdit !== null && (
          <IconButton label={G.edit.replace('{name}', name)} onClick={() => onEdit(department)}>
            <Icon name="pencil" />
          </IconButton>
        )}
      </td>
    </tr>
  );
}
