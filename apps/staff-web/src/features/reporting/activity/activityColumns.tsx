import { offeredNames } from '@ab/client-core';
import type { HrSwitches } from '@ab/settings';
import { ACTIVITY_RESULTS, ACTIVITY_ROLES, type ActivityView } from '@ab/shared';
import { Link } from '@tanstack/react-router';
import { createColumnHelper } from '@tanstack/react-table';
import type { ColumnFilterDef, DataTableFeatures } from '@/components/data-table/DataTable';
import { StatusChip, t, useClock, useViewerTz } from '@ab/web-kit';
import {
  actionGroupLabel,
  actionLabel,
  durationText,
  entityLabel,
  entityLink,
  formatAt,
  resultLabel,
  resultStyle,
  roleLabel,
} from './activity-format';

const col = createColumnHelper<DataTableFeatures, ActivityView>();

/** Action groups (key prefixes) that have labels; any other prefix still works from the URL. */
const actionFilter = (groups: readonly string[]): ColumnFilterDef => ({
  kind: 'select',
  options: groups.map((g) => ({ value: g, label: actionGroupLabel(g) })),
});
const roleFilter: ColumnFilterDef = { kind: 'select', options: ACTIVITY_ROLES.map((r) => ({ value: r, label: roleLabel(r) })) };
const entityFilter = (items: readonly string[]): ColumnFilterDef => ({
  kind: 'select',
  options: items.map((e) => ({ value: e, label: entityLabel(e) })),
});
const resultFilter: ColumnFilterDef = {
  kind: 'select',
  options: ACTIVITY_RESULTS.map((r) => ({ value: r, label: t.activity.results[r] })),
};

function EntityCell({ row }: { row: ActivityView }) {
  if (!row.entity) return <span className="text-ink-3">—</span>;
  const link = entityLink(row.entity, row.entity_id);
  const label = entityLabel(row.entity);
  return link ? (
    <Link {...link} className="text-lapis underline underline-offset-4">
      {label}
    </Link>
  ) : (
    <span className="text-ink-2">{label}</span>
  );
}

/** The row's time in the viewer's zone and cycle (12 or 24 h). */
function AtCell({ iso }: { iso: string }) {
  const clock = { ...useClock(), tz: useViewerTz() };
  return <span className="tabular-nums text-ink-2">{formatAt(iso, clock)}</span>;
}

interface Offered {
  groups: readonly string[];
  items: readonly string[];
}

/** Time, action, result and duration sort server-side; user, action, entity, result filter. */
const columnsWith = ({ groups, items }: Offered) => col.columns([
  col.accessor('at', {
    header: () => t.activity.at,
    cell: (c) => <AtCell iso={c.getValue()} />,
    meta: { className: 'whitespace-nowrap max-sm:order-4 max-sm:text-xs', sortKey: 'at' },
  }),
  col.accessor('actor_name', {
    id: 'role',
    header: () => t.activity.user,
    cell: (c) => (
      <span className="inline-flex items-center gap-2">
        <span>{c.getValue() ?? (c.row.original.actor_id ? t.activity.unknownUser : '—')}</span>
        <StatusChip tone="neutral" glyph="hollow" size="sm" label={roleLabel(c.row.original.actor_role)} />
      </span>
    ),
    meta: { className: 'max-sm:order-3', filter: roleFilter },
  }),
  col.accessor('action', {
    header: () => t.activity.action,
    cell: (c) => (
      <span className="font-semibold">{actionLabel(c.getValue(), c.row.original.entity)}</span>
    ),
    meta: { className: 'max-sm:order-1 max-sm:flex-[1_1_60%]', sortKey: 'action', filter: actionFilter(groups) },
  }),
  col.accessor('entity', {
    header: () => t.activity.entity,
    cell: (c) => <EntityCell row={c.row.original} />,
    meta: { className: 'max-sm:hidden', filter: entityFilter(items) },
  }),
  col.accessor('status', {
    id: 'result',
    header: () => t.activity.result,
    cell: (c) => <StatusChip {...resultStyle(c.getValue())} size="sm" label={resultLabel(c.getValue())} />,
    meta: { className: 'max-sm:order-2', sortKey: 'status', filter: resultFilter },
  }),
  col.accessor('duration_ms', {
    header: () => t.activity.duration,
    cell: (c) => <span className="tabular-nums text-ink-3">{durationText(c.row.original)}</span>,
    meta: { className: 'max-sm:hidden', sortKey: 'duration_ms' },
  }),
]);

/** Built once per choice of names: the table keeps its state while it is given the same columns. */
const built = new Map<string, ReturnType<typeof columnsWith>>();
export function activityColumns(values: HrSwitches) {
  const groups = offeredNames(t.activity.actions, values);
  const items = offeredNames(t.activity.entities, values);
  const key = [...groups, ...items].join(' ');
  const columns = built.get(key) ?? columnsWith({ groups, items });
  built.set(key, columns);
  return columns;
}
