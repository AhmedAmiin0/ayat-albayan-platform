// An in-memory contact_imports / contact_import_rows for the import's HTTP tests (test-only). It
// applies a row as crm_contacts_import_apply does: only while pending, matched by its number; a
// refused number is skipped 'teacher_only', one of the academy's own is invalid 'academy_number',
// a known one under «skip» is skipped 'exists' and a row with no number ends with no chat.
import type { CrmImportMatch } from '@ab/shared';
import { z } from 'zod';
import type {
  CrmHeldRow,
  CrmImportRecord,
  CrmImportRowRecord,
  CrmImportUpload,
} from '@/modules/messaging/numbers/crm/contacts/store';
import type { ContactMocks } from '@/modules/messaging/numbers/crm/contacts/tests/crm-contacts.mocks';

export const IMPORT_ID = '70000000-0000-4000-8000-000000000071';
const AT = '2026-12-20T08:00:00.000Z';
const applied = z.array(z.object({ row_no: z.number(), phone: z.string().nullable() }));
const ruleOf = z.object({ rule: z.string() }).catch({ rule: 'fill' });

const KNOWN_AS = new Map([
  ['skip', 'skipped'],
  ['fill', 'completed'],
  ['replace', 'replaced'],
]);
const SKIP_REASON = new Map([['skipped', 'exists']]);
const outcome = (r: { known: CrmImportMatch | undefined; rule: string }): string =>
  r.known === undefined ? 'created' : (KNOWN_AS.get(r.rule) ?? 'completed');
const asMatch = (refused: boolean, own: boolean): CrmImportMatch => ({
  contact_id: refused || own ? null : 'c0000000-0000-4000-8000-000000000071',
  has_phone: !own,
  refused,
  own_number: own,
  has_owner: false,
});

/** The numbers the platform holds, the teachers' only ones and the academy's own. */
interface StoreNumbers {
  known?: ReadonlySet<string>;
  refused?: ReadonlySet<string>;
  own?: ReadonlySet<string>;
}

export function importStore(m: ContactMocks, numbers: StoreNumbers = {}) {
  const { known = new Set(), refused = new Set(), own = new Set() } = numbers;
  const held = (phone: string) => known.has(phone) || refused.has(phone) || own.has(phone);
  const matchOf = (phone: string | null) =>
    phone === null || !held(phone) ? undefined : asMatch(refused.has(phone), own.has(phone));
  const state: { record: CrmImportRecord | null; rows: CrmImportRowRecord[] } = {
    record: null,
    rows: [],
  };
  const created: string[] = [];
  const write = (patch: Partial<CrmImportRecord>) => {
    if (state.record !== null) state.record = { ...state.record, ...patch };
    return state.record;
  };
  m.imports.create.mockImplementation(async (u: CrmImportUpload) => {
    state.rows = u.rows.map((cells, i) => ({
      row_no: i + 1,
      cells: [...cells],
      state: 'pending',
      reason: null,
    }));
    state.record = {
      ...{ id: IMPORT_ID, created_by: u.by, file_name: u.fileName, status: 'uploaded' },
      ...{ columns: u.columns, row_count: u.rows.length, settings: {}, totals: {} },
      ...{ created_at: AT, finished_at: null },
    };
    return state.record;
  });
  m.imports.one.mockImplementation(async () => state.record);
  m.imports.preview.mockImplementation(async (_id: string, settings: CrmImportRecord['settings']) =>
    ['uploaded', 'previewed'].includes(state.record?.status ?? '')
      ? write({ status: 'previewed', settings })
      : null,
  );
  m.imports.start.mockImplementation(async () =>
    ['previewed', 'failed'].includes(state.record?.status ?? '')
      ? write({ status: 'running', finished_at: null })
      : null,
  );
  m.imports.running.mockImplementation(async () =>
    state.record?.status === 'running' ? [state.record] : [],
  );
  m.imports.match.mockImplementation(
    async (input: { phones: readonly string[] }) =>
      new Map(
        input.phones.flatMap((p) => {
          const match = matchOf(p);
          return match === undefined ? [] : [[`phone:${p}`, match] as const];
        }),
      ),
  );
  const reasonOf = (phone: string | null, state: string) =>
    phone === null ? 'no_chat' : (SKIP_REASON.get(state) ?? null);
  const writtenAs = (phone: string | null, rule: string) => {
    const state = outcome({ known: matchOf(phone), rule });
    return { state, reason: reasonOf(phone, state) };
  };
  const fateOf = (phone: string | null, rule: string) => {
    const match = matchOf(phone);
    if (match?.own_number === true) return { state: 'invalid', reason: 'academy_number' };
    return match?.refused === true
      ? { state: 'skipped', reason: 'teacher_only' }
      : writtenAs(phone, rule);
  };
  const applyOne = (r: { row_no: number; phone: string | null }, rule: string) => {
    const row = state.rows.find((x) => x.row_no === r.row_no && x.state === 'pending');
    if (row === undefined) return;
    Object.assign(row, fateOf(r.phone, rule));
    if (row.state === 'created') created.push(r.phone ?? `row ${r.row_no}`);
  };
  m.imports.apply.mockImplementation(async (input: { rows: unknown }) => {
    const rule = ruleOf.parse(state.record?.settings).rule;
    for (const r of applied.parse(input.rows)) applyOne(r, rule);
    return [];
  });
  m.imports.finish.mockImplementation(async (_id: string, status: 'finished' | 'failed') => {
    const count = (s: string) => state.rows.filter((r) => r.state === s).length;
    const totals = {
      ...{ rows: state.rows.length, created: count('created'), completed: count('completed') },
      ...{ replaced: count('replaced'), skipped: count('skipped'), invalid: count('invalid') },
      no_phone: state.rows.filter((r) => r.reason === 'no_chat').length,
      exists: state.rows.filter((r) => r.reason === 'exists').length,
    };
    if (state.record?.status === 'running') write({ status, totals, finished_at: AT });
    return totals;
  });
  m.importRows.all.mockImplementation(async (_id: string, only?: string) =>
    state.rows.filter((r) => only === undefined || r.state === 'invalid'),
  );
  m.importRows.first.mockImplementation(async () => state.rows[0]?.cells ?? []);
  m.importRows.repeated.mockImplementation(
    async () => state.rows.filter((r) => r.reason === 'repeated').length,
  );
  m.importRows.hold.mockImplementation(async (_id: string, held: readonly CrmHeldRow[]) => {
    for (const h of held) {
      const row = state.rows.find((x) => x.row_no === h.row_no && x.state === 'pending');
      if (row) Object.assign(row, { state: h.state, reason: h.reason });
    }
  });
  return { state, created };
}
