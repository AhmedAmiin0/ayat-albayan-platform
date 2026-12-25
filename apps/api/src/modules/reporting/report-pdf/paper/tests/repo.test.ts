import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { readerOf } from '@/common/settings/settings.fakes';
import { ReportPaperRepo } from '@/modules/reporting/report-pdf/paper/report-paper.repo';
import { ReportPdfSettings } from '@/modules/reporting/report-pdf/report-pdf.settings';

const T = 'lesson_reports';
const TURN = { report_id: 'r1', round: 3 };
const MINE = [
  ['id', 'r1'],
  ['paper_round', 3],
  ['status', 'submitted'],
];

type Script = Parameters<typeof fakeDb>[0];
function setup(script: Script, minutes = 10) {
  const fake = fakeDb(script);
  const settings = readerOf(ReportPdfSettings, { report_teacher_edit_minutes: minutes });
  const eqs = () => fake.calls.filter((c) => c.method === 'eq').map((c) => c.args);
  return { ...fake, eqs, repo: new ReportPaperRepo(fake.db, settings) };
}

describe('ReportPaperRepo: the report row of one round', () => {
  it('wanted: from when on it may be printed (window + grace)', async () => {
    const row = { submitted_at: '2026-12-24T12:00:00+00:00' };
    const t = setup({ [T]: [{ data: row }] });
    const from = new Date('2026-12-24T12:11:00Z');
    await expect(t.repo.wanted(TURN)).resolves.toEqual({ from });
    expect(t.eqs()).toEqual(MINE);
    expect(t.argsOf(T, 'in')).toEqual(['pdf_status', ['pending', 'rendering']]);
  });

  it('wanted: null once it is gone, printed, given up or asked for again', async () => {
    const t = setup({ [T]: [{ data: null }] });
    await expect(t.repo.wanted(TURN)).resolves.toBeNull();
  });

  it('start: marks it as being printed, also after a process that died', async () => {
    const t = setup({ [T]: [{ data: [{ id: 'r1' }] }] });
    await expect(t.repo.start(TURN)).resolves.toBe(true);
    expect(t.argsOf(T, 'update')).toEqual([{ pdf_status: 'rendering', pdf_error: null }]);
    expect(t.eqs()).toEqual(MINE);
    expect(t.argsOf(T, 'in')).toEqual(['pdf_status', ['pending', 'rendering']]);
  });

  it('start: false when the round is over', async () => {
    await expect(setup({ [T]: [{ data: [] }] }).repo.start(TURN)).resolves.toBe(false);
  });

  it('ready and failed change only the row of their round', async () => {
    const ready = setup({ [T]: [{ data: [] }] });
    await ready.repo.ready(TURN, 's/l.pdf');
    expect(ready.argsOf(T, 'update')).toEqual([
      { pdf_status: 'ready', pdf_path: 's/l.pdf', pdf_error: null },
    ]);
    expect(ready.eqs()).toEqual(MINE);
    expect(ready.argsOf(T, 'in')).toEqual(['pdf_status', ['pending', 'rendering']]);
    const failed = setup({ [T]: [{ data: [{ id: 'r1' }] }] });
    await failed.repo.failed(TURN, 'too_long');
    expect(failed.argsOf(T, 'update')).toEqual([{ pdf_status: 'failed', pdf_error: 'too_long' }]);
    expect(failed.eqs()).toEqual(MINE);
  });

  it('failed: true for a round that was given up before, and the reason of then stays', async () => {
    const t = setup({ [T]: [{ data: [] }, { data: { id: 'r1' } }, { data: [] }, {}] });
    await expect(t.repo.failed(TURN, 'threw')).resolves.toBe(true);
    expect(t.argsOf(T, 'in')).toEqual(['pdf_status', ['pending', 'rendering']]);
    await expect(t.repo.failed(TURN, 'threw')).resolves.toBe(false);
  });

  it('whose: the student and the lesson of a report whose PDF failed, else null', async () => {
    const student = { id: 's1', name: 'سلمى' };
    const link = { student, lesson: { starts_at: '2026-12-24T22:30:00+00:00' } };
    const t = setup({ [T]: [{ data: { link } }, { data: null }] });
    await expect(t.repo.whose('r1')).resolves.toEqual({
      student,
      startsAt: new Date('2026-12-24T22:30:00Z'),
    });
    expect(t.eqs()).toEqual([
      ['id', 'r1'],
      ['pdf_status', 'failed'],
    ]);
    await expect(t.repo.whose('r1')).resolves.toBeNull();
  });

  it('givenUp: whether this very round was given up', async () => {
    const t = setup({ [T]: [{ data: { id: 'r1' } }, { data: null }] });
    await expect(t.repo.givenUp(TURN)).resolves.toBe(true);
    expect(t.eqs()).toEqual([...MINE, ['pdf_status', 'failed']]);
    await expect(t.repo.givenUp(TURN)).resolves.toBe(false);
  });

  it('askMissing: the SQL function, and how many it wrote', async () => {
    const t = setup({ 'rpc:ask_missing_report_papers': [{ data: 2 }] });
    await expect(t.repo.askMissing()).resolves.toBe(2);
  });

  it('a database error is thrown, never read as «not wanted»', async () => {
    const t = setup({ [T]: [{ error: { message: 'timeout' } }] });
    await expect(t.repo.wanted(TURN)).rejects.toThrow('timeout');
    const other = setup({ [T]: [{ error: { message: 'timeout' } }] });
    await expect(other.repo.whose('r1')).rejects.toThrow('timeout');
    const why = setup({ [T]: [{ error: { message: 'timeout' } }] });
    await expect(why.repo.givenUp(TURN)).rejects.toThrow('timeout');
  });

  it.each<[string, (repo: ReportPaperRepo) => Promise<unknown>]>([
    ['start', (repo) => repo.start(TURN)],
    ['ready', (repo) => repo.ready(TURN, 's/l.pdf')],
    ['failed', (repo) => repo.failed(TURN, 'threw')],
    ['askMissing', (repo) => repo.askMissing()],
  ])(
    '%s: a write the database refuses is thrown, never read as «the round is over»',
    (_, write) => {
      const refused = [{ error: { message: 'timeout' } }];
      const t = setup({ [T]: refused, 'rpc:ask_missing_report_papers': refused });
      return expect(write(t.repo)).rejects.toThrow('timeout');
    },
  );
});
