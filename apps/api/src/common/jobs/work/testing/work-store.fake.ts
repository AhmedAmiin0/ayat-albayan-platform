import { randomUUID } from 'node:crypto';
import type { WorkDue, WorkItem } from '@/common/jobs/work/work.schemas';
import type {
  WorkClaim,
  WorkDueQuery,
  WorkFinish,
  WorkRequest,
  WorkStore,
} from '@/common/jobs/work/work.types';
import type { FakeRow } from './work-store.fake.types';

// Test helper (not a test): public.work_items in memory, with the rules of enqueue_work, claim_work
// and finish_work. e2e/tests/platform/work-items*.sql.spec.ts proves the same rules on the SQL.

const USEFUL_MS = 14 * 86_400_000;

type Of<S> = WorkFinish & { state: S };
type Finishes = { [S in WorkFinish['state']]: Of<S> };
type Apply = { [S in WorkFinish['state']]: (r: FakeRow, f: Finishes[S], now: number) => void };

const giveBack = (r: FakeRow) => Object.assign(r, { tries: Math.max(0, r.tries - 1), code: null });
const again = (r: FakeRow, f: { code: string; wait_ms: number }, now: number) =>
  Object.assign(r, { code: f.code, dueAt: now + f.wait_ms });

const APPLY: Apply = {
  done: (r) => Object.assign(r, { state: 'done', code: null }),
  failed: (r, f) => Object.assign(r, { state: 'failed', code: f.code }),
  retry: again,
  later: (r, f, now) => {
    giveBack(r);
    if (r.waits === 0) r.firstDueAt = now;
    r.waits += 1;
    again(r, f, now);
  },
  returned: (r, _f, now) => (giveBack(r), (r.dueAt = now)),
  planned: (r, f, now) => {
    const at = now + f.wait_ms;
    const asNew = { tries: 0, waits: 0, code: null };
    Object.assign(r, { ...asNew, dueAt: at, firstDueAt: at, usefulUntil: at + USEFUL_MS });
  },
};

function applyFinish<S extends WorkFinish['state']>(state: S, f: Finishes[S], r: FakeRow) {
  return (now: number) => APPLY[state](r, f, now);
}

const twins = (a: FakeRow, b: FakeRow) => a.kind === b.kind && a.subject === b.subject;

export class FakeWorkStore implements WorkStore {
  readonly rows: FakeRow[] = [];
  /** Every claim, so a test can see that a delivery asked for nothing. */
  claims = 0;
  /** The items that claims named: what a ticket brought. */
  readonly named: number[] = [];

  constructor(private readonly now: () => number) {}

  add(requests: readonly WorkRequest[]): Promise<number> {
    return Promise.resolve(requests.filter((r) => this.addOne(r)).length);
  }

  claim(c: WorkClaim): Promise<WorkItem[]> {
    this.claims += 1;
    if (c.item !== undefined) this.named.push(c.item);
    const now = this.now();
    const held = this.rows.filter((r) => c.kinds.includes(r.kind) && this.held(r)).length;
    const due = this.takeables(c.kinds)
      .filter((r) => c.item === undefined || r.id === c.item)
      .slice(0, Math.max(0, Math.min(c.take, c.atOnce - held)));
    for (const r of due) {
      Object.assign(r, { tries: r.tries + 1, token: randomUUID(), dueAt: now + c.holdMs });
    }
    return Promise.resolve(due.map((r) => this.itemOf(r)));
  }

  due({ kinds, limit }: WorkDueQuery): Promise<WorkDue[]> {
    const due = this.takeables(kinds).slice(0, limit);
    return Promise.resolve(due.map(({ id, kind, tries }) => ({ id, kind, tries })));
  }

  finish(item: Pick<WorkItem, 'id' | 'token'>, finish: WorkFinish): Promise<boolean> {
    const row = this.rows.find((r) => r.id === item.id && r.token === item.token);
    if (row?.state !== 'open') return Promise.resolve(false);
    const newer = this.rows.some((r) => r.state === 'open' && twins(r, row) && r.id > row.id);
    row.token = null;
    if (newer && finish.state !== 'done')
      Object.assign(row, { state: 'stopped', code: 'replaced' });
    else applyFinish(finish.state, finish, row)(this.now());
    return Promise.resolve(true);
  }

  private addOne(req: WorkRequest): boolean {
    if (this.rows.some((r) => r.kind === req.kind && r.key === req.key)) return false;
    const now = this.now();
    const times = { dueAt: now, firstDueAt: now, usefulUntil: now + USEFUL_MS };
    const row: FakeRow = {
      ...req,
      ...times,
      ...{ id: this.rows.length + 1, state: 'open', tries: 0, waits: 0, token: null, code: null },
    };
    for (const r of this.rows.filter((old) => twins(old, row) && this.replaceable(old))) {
      Object.assign(r, { state: 'stopped', code: 'replaced', token: null });
    }
    this.rows.push(row);
    return true;
  }

  private takeables(kinds: readonly string[]): FakeRow[] {
    return this.rows
      .filter((r) => kinds.includes(r.kind) && this.takeable(r))
      .sort((a, b) => kinds.indexOf(a.kind) - kinds.indexOf(b.kind) || a.dueAt - b.dueAt);
  }

  private held(r: FakeRow): boolean {
    return r.state === 'open' && r.token !== null && r.dueAt > this.now();
  }

  private replaceable(r: FakeRow): boolean {
    return ['open', 'failed'].includes(r.state) && !this.held(r);
  }

  private takeable(r: FakeRow): boolean {
    const first = this.rows.find((o) => o.state === 'open' && twins(o, r));
    return first === r && r.dueAt <= this.now() && r.usefulUntil > this.now();
  }

  private itemOf({ firstDueAt, token, ...r }: FakeRow): WorkItem {
    return { ...r, token: token ?? '', first_due_at: new Date(firstDueAt).toISOString() };
  }
}
