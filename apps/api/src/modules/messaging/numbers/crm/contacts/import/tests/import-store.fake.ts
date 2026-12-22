// An in-memory contact_imports / contact_import_rows for the import's HTTP tests (test-only). It
// applies a row as crm_contacts_import_apply does: only while pending, matched by its number.
import type { Json } from '@ab/db';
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
const outcome = (r: { known: boolean; rule: string }): string =>
  r.known ? (KNOWN_AS.get(r.rule) ?? 'completed') : 'created';

export function importStore(m: ContactMocks, known = new Set<string>()) {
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
  m.imports.preview.mockImplementation(async (_id: string, settings: Json) =>
    ['uploaded', 'previewed'].includes(state.record?.status ?? '')
      ? write({ status: 'previewed', settings })
      : null,
  );
  m.imports.start.mockImplementation(async () =>
    state.record?.status === 'previewed' ? write({ status: 'running' }) : null,
  );
  m.imports.running.mockImplementation(async () =>
    state.record?.status === 'running' ? [state.record] : [],
  );
  m.imports.match.mockImplementation(
    async (input: { phones: readonly string[] }) =>
      new Set(input.phones.filter((p) => known.has(p)).map((p) => `phone:${p}`)),
  );
  const applyOne = (r: { row_no: number; phone: string | null }, rule: string) => {
    const row = state.rows.find((x) => x.row_no === r.row_no && x.state === 'pending');
    if (row === undefined) return;
    row.state = outcome({ known: r.phone !== null && known.has(r.phone), rule });
    if (row.state === 'created') created.push(r.phone ?? `row ${r.row_no}`);
  };
  m.imports.apply.mockImplementation(async (input: { rows: Json }) => {
    const rule = ruleOf.parse(state.record?.settings).rule;
    for (const r of applied.parse(input.rows)) applyOne(r, rule);
    return [];
  });
  m.imports.finish.mockImplementation(async () => {
    const count = (s: string) => state.rows.filter((r) => r.state === s).length;
    const totals = {
      ...{ rows: state.rows.length, created: count('created'), completed: count('completed') },
      ...{ replaced: count('replaced'), skipped: count('skipped'), invalid: count('invalid') },
    };
    if (state.record?.status === 'running') write({ status: 'finished', totals, finished_at: AT });
    return totals;
  });
  m.importRows.all.mockImplementation(async (_id: string, only?: string) =>
    state.rows.filter((r) => only === undefined || r.state === only),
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
