import type { Tables, TablesInsert } from '@ab/db';
import { addCalendarDays } from '@ab/time';
import type {
  ActivityListQuery,
  ActivityPage,
  ActivityResult,
  ActivitySortKey,
  ActivityView,
} from '@ab/shared';
import { activityViewSchema } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import type { SortSpec } from '@/common/db/list-sort';
import { readPage } from '@/common/db/page';

/** Newest first by default; every key sorts server-side (R-NFR-08). */
const SORT: SortSpec<ActivitySortKey> = {
  columns: {
    at: { column: 'at' },
    action: { column: 'action' },
    status: { column: 'status' },
    duration_ms: { column: 'duration_ms' },
  },
  fallback: [{ column: 'at', ascending: false }],
};

/** The academy's calendar day (Asia/Riyadh, UTC+3 all year) → its UTC bounds. */
const RIYADH = '+03:00';
const dayStart = (day: string): string => `${day}T00:00:00${RIYADH}`;
export function nextDayStart(day: string): string {
  return dayStart(addCalendarDays(day, 1));
}

/** `like` prefix with the wildcards escaped ('students_x' matches literally). */
export const likePrefix = (value: string): string =>
  `${value.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

type Row = Tables<'v_activity_log'>;

/** The view's columns are typed nullable (PostgREST); the table's are not, so these never fire. */
const text = (v: string | null): string => v ?? '';
const num = (v: number | null): number => v ?? 0;

/** A meta that is not a plain object reads as empty. */
const ANY_META = activityViewSchema.shape.meta.catch({});

function toView(r: Row): ActivityView {
  const meta = ANY_META.parse(r.meta);
  return {
    id: text(r.id),
    at: text(r.at),
    actor_id: r.actor_id,
    actor_name: r.actor_name,
    actor_role: r.actor_role ?? 'public',
    action: text(r.action),
    method: text(r.method),
    route: text(r.route),
    entity: r.entity,
    entity_id: r.entity_id,
    status: num(r.status),
    duration_ms: num(r.duration_ms),
    meta,
  };
}

const baseQuery = (db: Db) => db.from('v_activity_log').select('*', { count: 'exact' });
type Query = ReturnType<typeof baseQuery>;
type Filter = (q: Query, f: ActivityListQuery) => Query;

const when =
  <V>(pick: (f: ActivityListQuery) => V | undefined, apply: (q: Query, v: V) => Query): Filter =>
  (q, f) => {
    const value = pick(f);
    return value === undefined ? q : apply(q, value);
  };

const BY_RESULT: Record<ActivityResult, (q: Query) => Query> = {
  ok: (q) => q.lt('status', 400),
  error: (q) => q.gte('status', 400),
};

/** Each set filter narrows the view, in this order. */
const FILTERS: readonly Filter[] = [
  when(
    (f) => f.actor_id,
    (q, v) => q.eq('actor_id', v),
  ),
  when(
    (f) => f.role,
    (q, v) => q.eq('actor_role', v),
  ),
  when(
    (f) => f.action,
    (q, v) => q.like('action', likePrefix(v)),
  ),
  when(
    (f) => f.entity,
    (q, v) => q.eq('entity', v),
  ),
  when(
    (f) => f.entity_id,
    (q, v) => q.eq('entity_id', v),
  ),
  when(
    (f) => f.result,
    (q, v) => BY_RESULT[v](q),
  ),
  when(
    (f) => f.from,
    (q, v) => q.gte('at', dayStart(v)),
  ),
  when(
    (f) => f.to,
    (q, v) => q.lt('at', nextDayStart(v)),
  ),
];

/** GET /activity pages (admin only), the writer's inserts and the retention prune. */
@Injectable()
export class ActivityRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async list(f: ActivityListQuery): Promise<ActivityPage> {
    const { rows, total } = await readPage(() => this.filtered(f), f, SORT);
    return { items: rows.map(toView), total, page: f.page, pageSize: f.pageSize };
  }

  insert(batch: TablesInsert<'activity_log'>[]) {
    return this.db.from('activity_log').insert(batch);
  }

  prune() {
    return this.db.rpc('prune_activity_log');
  }

  private filtered(f: ActivityListQuery) {
    return FILTERS.reduce((q, apply) => apply(q, f), baseQuery(this.db));
  }
}
