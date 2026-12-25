import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  crmInboxApp,
  ID,
  inboxOn,
  PHONE,
  seesEverything,
  USERS,
  type CrmInboxApp,
} from '@/modules/messaging/numbers/crm/inbox/tests/crm-inbox.fakes';

const URL = `/crm/inbox/conversations/${ID}/notes`;
const NOTE = 'e0000000-0000-4000-8000-0000000000e1';
const AT = '2026-12-18T08:00:00.000Z';
const TYPED = 'رقم الأم +966 50 123 4567، والموعد 2026-12-20 الساعة 10:30';
const MASKED = 'رقم الأم •••، والموعد 2026-12-20 الساعة 10:30';
const add = (body: object, token: 'admin' | 'sales' | 'teacher' = 'sales') => ({
  method: 'POST' as const,
  url: URL,
  token,
  body,
});

describe('GET / POST /crm/inbox/conversations/:id/notes', () => {
  let t: CrmInboxApp;
  beforeAll(async () => {
    t = await crmInboxApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    seesEverything(t);
    inboxOn(t);
    t.notes.add.mockResolvedValue({ id: NOTE, created_at: AT });
    t.inbox.names.mockResolvedValue(new Map([[USERS.sales.id, 'سارة']]));
  });

  it('adds a note with its mentions deduped, 201 with the author named', async () => {
    const res = await t.call(
      add({ body: ' اتصلت بها ', mentions: [USERS.admin.id, USERS.admin.id] }),
    );
    expect(res.statusCode).toBe(201);
    expect(t.notes.add).toHaveBeenCalledWith({
      conversationId: ID,
      authorId: USERS.sales.id,
      body: 'اتصلت بها',
      mentions: [USERS.admin.id],
    });
    expect(res.json()).toMatchObject({ id: NOTE, author: { id: USERS.sales.id, name: 'سارة' } });
  });

  it('a mention of someone who cannot see the chat is 400 invalid_mention, nothing written', async () => {
    t.inbox.seers.mockImplementation(
      async (i: { profiles: string[] }) =>
        new Set(i.profiles.filter((p) => p !== USERS.assistant.id)),
    );
    const res = await t.call(add({ body: 'x', mentions: [USERS.assistant.id] }));
    expect([res.statusCode, res.json().code]).toEqual([400, 'invalid_mention']);
    expect(t.notes.add).not.toHaveBeenCalled();
  });

  it('lists the notes oldest first with their authors, one names read', async () => {
    t.notes.list.mockResolvedValue([
      {
        id: NOTE,
        conversation_id: ID,
        author_id: USERS.sales.id,
        body: 'x',
        mentions: [],
        created_at: AT,
        edited_at: null,
      },
    ]);
    const res = await t.call({ method: 'GET', url: URL, token: 'admin' });
    expect(res.json().items).toEqual([expect.objectContaining({ id: NOTE, body: 'x' })]);
    expect(t.inbox.names).toHaveBeenCalledTimes(1);
  });

  it('a teacher writes and reads notes only on her own chats, and no phone leaves', async () => {
    t.inbox.seers.mockResolvedValue(new Set());
    expect((await t.call(add({ body: 'x', mentions: [] }, 'teacher'))).statusCode).toBe(404);
    expect((await t.call({ method: 'GET', url: URL, token: 'teacher' })).statusCode).toBe(404);
    seesEverything(t);
    t.inbox.names.mockResolvedValue(new Map([[USERS.sales.id, PHONE]]));
    t.notes.list.mockResolvedValue([
      {
        id: NOTE,
        conversation_id: ID,
        author_id: USERS.sales.id,
        body: 'x',
        mentions: [],
        created_at: AT,
        edited_at: null,
      },
    ]);
    const res = await t.call({ method: 'GET', url: URL, token: 'teacher' });
    expect(res.statusCode).toBe(200);
    expect(res.body).not.toContain('501234567');
  });

  it('a teacher reads a note without the number in it, sales read it whole', async () => {
    t.notes.list.mockResolvedValue([
      {
        ...{ id: NOTE, conversation_id: ID, author_id: USERS.sales.id, body: TYPED },
        ...{ mentions: [], created_at: AT, edited_at: null },
      },
    ]);
    const read = async (url: string, token: 'admin' | 'sales' | 'teacher') =>
      (await t.call({ method: 'GET', url, token })).json().items[0].body;
    expect(await read(URL, 'teacher')).toBe(MASKED);
    expect(await read(`${URL}?as=teacher`, 'admin')).toBe(MASKED);
    expect(await read(URL, 'sales')).toBe(TYPED);
  });

  it('add stores the text as written; a teacher reads hers back without the number', async () => {
    const res = await t.call(add({ body: TYPED, mentions: [] }, 'teacher'));
    expect(t.notes.add).toHaveBeenCalledWith(expect.objectContaining({ body: TYPED }));
    expect(res.json().body).toBe(MASKED);
    expect((await t.call(add({ body: TYPED, mentions: [] }, 'sales'))).json().body).toBe(TYPED);
  });

  it('an empty note is 400', async () => {
    expect((await t.call(add({ body: '   ', mentions: [] }))).statusCode).toBe(400);
  });
});
