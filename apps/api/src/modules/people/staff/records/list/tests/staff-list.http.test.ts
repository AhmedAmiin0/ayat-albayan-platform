import { aPaperKind } from '@ab/shared/testing';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { parseCursor } from '@/modules/people/staff/records/list/staff-cursor';
import { staffApp, type StaffApp } from '@/modules/people/staff/records/tests/staff-records.fakes';
import { facts, ID, pageRow } from '@/modules/people/staff/records/tests/staff-records.rows';

const IDENTITY = aPaperKind('identity').build();
const DAY_MS = 86_400_000;
const PHOTO = 'https://files.test/photo.jpg';

describe('GET /hr/staff', () => {
  let t: StaffApp;
  beforeAll(async () => {
    t = await staffApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    t.reset();
    t.kinds.all.mockResolvedValue([IDENTITY]);
    t.people.counts.mockResolvedValue({ working: 2, away_today: 1 });
  });

  const list = (query = '') => t.call({ method: 'GET', url: `/hr/staff${query}` });
  const asked = () => t.people.page.mock.calls[0]?.[0];

  it('shows who a person is, the contract of today, the papers and a day off', async () => {
    const links = { teacher_id: ID.teacher, profile_id: ID.login, leader_id: ID.leader };
    const job = { department_id: ID.department, department_name: 'التدريس', job_title: 'مشرفة' };
    const contract = { contract_kind: 'open' as const, paid_by: 'lesson' as const };
    t.people.page.mockResolvedValue([pageRow({ ...links, ...job, ...contract, away_today: true })]);
    t.people.facts.mockResolvedValue([facts(ID.member)]);
    const leader = { id: ID.leader, name: 'سارة حسن', teacher_id: null, profile_id: null };
    t.people.named.mockResolvedValue([leader]);
    t.photos.ofProfiles.mockResolvedValue(new Map([[ID.login, PHOTO]]));
    const { status, body } = await list();
    expect(status).toBe(200);
    expect(body).toEqual({
      items: [
        {
          ...{ id: ID.member, name: 'هدى سمير', avatar_url: PHOTO, role: 'teacher' },
          ...{ job_title: 'مشرفة', department: { id: ID.department, name: 'التدريس' } },
          manager: { id: ID.leader, name: 'سارة حسن', avatar_url: null },
          ...{ work_kind: 'employee', ended_on: null },
          contract: { kind: 'open', paid_by: 'lesson' },
          papers: { state: 'missing', count: 1 },
          away_today: true,
        },
      ],
      next_cursor: null,
      counts: { working: 2, papers_ending: 0, papers_waiting: 0, away_today: 1 },
      server_now: expect.any(String),
    });
  });

  it('says null, not nothing, where the caller may know there is no contract', async () => {
    t.people.page.mockResolvedValue([pageRow()]);
    expect((await list()).body.items[0]).toMatchObject({ contract: null, away_today: false });
  });

  it('asks for the search, its digits, the department and the state', async () => {
    await list(`?q=${encodeURIComponent('0500 000 101')}&department=${ID.department}&state=left`);
    expect(asked()).toMatchObject({
      ...{ search: '0500 000 101', digits: '500000101', department: ID.department },
      ...{ noDepartment: false, state: 'left', leader: null, ids: null, after: null },
    });
    t.reset();
    await list('?q=%20&department=none');
    expect(asked()).toMatchObject({ search: null, department: null, noDepartment: true });
  });

  it('goes on after the last row shown, and only while there is more', async () => {
    const rows = Array.from({ length: 51 }, (_, n) =>
      pageRow({ member_id: ID.member.replace(/01$/, String(n + 10)), name_key: `اسم ${n + 10}` }),
    );
    t.people.page.mockResolvedValue(rows);
    const first = (await list()).body;
    expect(first.items).toHaveLength(50);
    const last = { name_key: 'اسم 59', id: ID.member.replace(/01$/, '59') };
    expect(parseCursor(first.next_cursor)).toEqual(last);
    t.people.page.mockClear();
    t.people.page.mockResolvedValue(rows.slice(50));
    const second = await list(`?cursor=${String(first.next_cursor)}`);
    expect(second.body.next_cursor).toBeNull();
    expect(asked()).toMatchObject({ after: last });
  });

  it('refuses a cursor it never wrote, and an unknown filter', async () => {
    expect(await list('?cursor=abc')).toMatchObject({
      ...{ status: 400, body: { code: 'invalid_cursor' } },
    });
    expect((await list('?state=gone')).status).toBe(400);
    expect(t.people.page).not.toHaveBeenCalled();
  });

  it('counts and filters by the state of papers it shows', async () => {
    const paper = (valid_until: string) => ({
      ...{ kind_id: IDENTITY.id, contract_id: null, valid_until, accepted_at: '2026-01-01T00:00Z' },
    });
    const soon = new Date(Date.now() + 5 * DAY_MS).toISOString().slice(0, 10);
    const ending = facts(ID.member, { papers: [paper(soon)] });
    t.people.facts.mockResolvedValue([ending, facts(ID.other)]);
    t.people.page.mockResolvedValue([pageRow()]);
    const { body } = await list('?papers=ending');
    expect(asked()).toMatchObject({ ids: [ID.member] });
    expect(body.counts.papers_ending).toBe(1);
    expect(body.items[0].papers.state).toBe('ending');
  });

  it('counts and finds those who sent a paper that waits, whatever their others say', async () => {
    const sent = { kind_id: IDENTITY.id, contract_id: null, valid_until: null, accepted_at: null };
    t.people.facts.mockResolvedValue([facts(ID.member, { papers: [sent] }), facts(ID.other)]);
    t.people.page.mockResolvedValue([pageRow()]);
    const { body } = await list('?papers=waiting');
    expect(asked()).toMatchObject({ ids: [ID.member] });
    expect(body.counts.papers_waiting).toBe(1);
    expect(body.items[0].papers).toEqual({ state: 'missing', count: 1 });
  });

  it('asks nothing of who has left, and says whose papers are past their time', async () => {
    const owner = { is_teacher: false, lives_abroad: null, ended_on: '2020-01-31' };
    const old = { kind_id: IDENTITY.id, contract_id: null, valid_until: null, accepted_at: null };
    t.people.facts.mockImplementation(async ({ left }) =>
      left ? [facts(ID.member, { owner, papers: [old] }), facts(ID.other, { owner })] : [],
    );
    t.people.page.mockResolvedValue([
      pageRow({ ended_on: '2020-01-31' }),
      pageRow({ member_id: ID.other, ended_on: '2020-01-31' }),
    ]);
    const all = await list('?state=left');
    const past = { state: 'past_keep', count: 1 };
    expect(all.body.items.map((row: { papers: object }) => row.papers)).toEqual([
      past,
      { state: 'complete' },
    ]);
    const idsFor = async (papers: string) => {
      t.people.page.mockClear();
      await list(`?state=left&papers=${papers}`);
      return asked()?.ids;
    };
    expect(await idsFor('past_keep')).toEqual([ID.member]);
    expect(await idsFor('complete')).toEqual([ID.other]);
    expect(await idsFor('missing')).toEqual([]);
  });

  it('reads the papers of who has left only for the list that shows them', async () => {
    await list();
    expect(t.people.facts.mock.calls.map(([ask]) => ask)).toEqual([{ leader: null, ids: null }]);
  });
});
