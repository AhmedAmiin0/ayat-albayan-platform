import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  crmInboxApp,
  ID,
  inboxOn,
  seesEverything,
  USERS,
  type CrmInboxApp,
  type Token,
} from '@/modules/messaging/numbers/crm/inbox/tests/crm-inbox.fakes';

const COLLEAGUE = 'a0000000-0000-4000-8000-0000000000c4';
const OFFICE = [USERS.admin.id, USERS.sales.id].map((profile_id) => ({ profile_id }));

describe('whom a note may name, and what the answer tells (docs/71 Part 2)', () => {
  let t: CrmInboxApp;
  beforeAll(async () => {
    t = await crmInboxApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    seesEverything(t);
    inboxOn(t);
    t.inbox.team.mockResolvedValue(OFFICE);
    t.notes.add.mockResolvedValue({
      id: 'e0000000-0000-4000-8000-0000000000e1',
      created_at: '2026-12-18T08:00:00.000Z',
    });
  });

  /** A colleague who teaches sees the chat only while they hold it. */
  const held = (by: string | null): void => {
    const seers = [USERS.admin.id, USERS.sales.id, USERS.teacher.id, by];
    t.inbox.seers.mockImplementation(
      async (i: { profiles: string[] }) => new Set(i.profiles.filter((p) => seers.includes(p))),
    );
  };
  const name = async (mention: string, token: Token) => {
    const url = `/crm/inbox/conversations/${ID}/notes`;
    const body = { body: 'x', mentions: [mention] };
    const res = await t.call({ method: 'POST', url, token, body });
    return [res.statusCode, res.json().code];
  };

  it('a teacher gets the same answer about a colleague who holds the chat and one who does not', async () => {
    held(COLLEAGUE);
    const holder = await name(COLLEAGUE, 'teacher');
    held(null);
    expect([holder, await name(COLLEAGUE, 'teacher')]).toEqual([
      [400, 'invalid_mention'],
      [400, 'invalid_mention'],
    ]);
    expect(t.notes.add).not.toHaveBeenCalled();
  });

  it('a teacher names the office, whoever holds the chat', async () => {
    for (const by of [null, COLLEAGUE]) {
      held(by);
      expect(await name(USERS.sales.id, 'teacher')).toEqual([201, undefined]);
    }
  });

  it('staff still name the colleague who holds the chat, and only them', async () => {
    held(COLLEAGUE);
    expect(await name(COLLEAGUE, 'sales')).toEqual([201, undefined]);
    held(null);
    expect(await name(COLLEAGUE, 'sales')).toEqual([400, 'invalid_mention']);
    expect(t.inbox.team).not.toHaveBeenCalled();
  });

  it('a teacher reads only the mentions of herself and of the office, the office reads all', async () => {
    const mentions = [USERS.sales.id, COLLEAGUE, USERS.teacher.id];
    const note = {
      ...{ id: 'e0000000-0000-4000-8000-0000000000e1', conversation_id: ID, body: 'x', mentions },
      ...{ author_id: USERS.sales.id, created_at: '2026-12-18T08:00:00.000Z', edited_at: null },
    };
    t.notes.list.mockResolvedValue([note]);
    const read = async (token: Token, as = '') => {
      const url = `/crm/inbox/conversations/${ID}/notes${as}`;
      return (await t.call({ method: 'GET', url, token })).json().items[0].mentions;
    };
    expect(await read('teacher')).toEqual([USERS.sales.id, USERS.teacher.id]);
    expect(await read('admin', '?as=teacher')).toEqual([USERS.sales.id]);
    t.inbox.team.mockClear();
    for (const token of ['sales', 'admin'] as const) expect(await read(token)).toEqual(mentions);
    expect(t.inbox.team).not.toHaveBeenCalled();
  });
});
