import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { DB } from '@/common/db/db.module';
import { PHONE, threadRow } from '@/modules/messaging/inbox/inbox.fakes';
import { refUrl } from '@/modules/messaging/inbox/teacher-ref.fakes';
import { inboxApp } from '@/modules/messaging/inbox/test-app';
import { messageRow } from '@/modules/messaging/whatsapp/sender/sender.fakes';

type App = Awaited<ReturnType<typeof inboxApp>>;
type Token = 'teacher' | 'sales' | 'admin';
const ADDRESS = `/pay/${'k'.repeat(43)}`;
const BY_HAND = `رابط دفع باقة ريم: 120 ر.س\nhttps://api.example.test${ADDRESS}`;
const AFTER = '2026-10-27T10:00:00.000Z';
const ids = { renewal: 'a1', typed: 'a2', plain: 'a3' };
const id = (end: string) => `c0000000-0000-4000-8000-0000000000${end}`;

const at = { phone_e164: PHONE, created_at: '2026-10-27T10:00:30Z', updated_at: AFTER };
const row = (end: string, over: Parameters<typeof messageRow>[0]) =>
  messageRow({ id: id(end), template_key: null, template_params: null, ...at, ...over });
const ROWS = [
  row(ids.renewal, {
    template_key: 'academy_package_renewal_link_v1',
    template_params: {
      '1': 'ريم',
      '2': '8 حلقات',
      '3': '120 ر.س',
      '4': `https://x.test${ADDRESS}`,
    },
  }),
  row(ids.typed, { body: BY_HAND }),
  row(ids.plain, { body: 'تمام', reply_to_message_id: id(ids.typed) }),
];

/** The quoted rows, as the one read of the quotes answers them. */
const quoted = (rows: unknown[]) => {
  const chain: object = Object.assign(Promise.resolve({ data: rows, error: null }), {
    ...{ select: () => chain, in: () => chain, eq: () => chain },
  });
  return chain;
};
const quote = { id: id(ids.typed), direction: 'outbound', body: BY_HAND, media_mime: null };

/** Every place the inbox shows a message, as each caller opens it. */
const chat = (token: Token, rest: string) =>
  token === 'teacher' ? refUrl(PHONE, rest) : `/threads/${encodeURIComponent(PHONE)}${rest}`;
const PLACES = {
  list: () => '/threads',
  page: (token: Token) => chat(token, ''),
  delta: (token: Token) =>
    chat(token, `?after=${encodeURIComponent(AFTER)}&pending=${id(ids.typed)}`),
  sync: () => '/threads/sync',
};
const found = (token: Token, q: string) => ({
  chat: chat(token, `/search?q=${encodeURIComponent(q)}`),
  all: `/threads/search?q=${encodeURIComponent(q)}`,
});

describe('a teacher’s inbox holds neither a price nor a payment address (R-TCH-03)', () => {
  let t: App;
  beforeAll(async () => {
    t = await inboxApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.resetAllMocks();
    const me = { id: 'tch-1', display_name_ar: 'أبرار', phone_e164: '+201001234567' };
    t.teacher.teacher.mockResolvedValue(me);
    t.teacher.phones.mockResolvedValue([PHONE]);
    t.teacher.unread.mockResolvedValue(new Map());
    const last = threadRow({ last_body: BY_HAND, last_direction: 'outbound' });
    t.queries.list.mockResolvedValue({ items: [last], total: 1 });
    t.queries.thread.mockResolvedValue(last);
    t.queries.messages.mockResolvedValue([...ROWS].reverse());
    t.queries.lessons.mockResolvedValue([]);
    t.queries.people.mockResolvedValue({ guardian: null, lead: null, students: [] });
    t.queries.familyTags.mockResolvedValue(new Map());
    t.queries.unsupported.mockImplementation(async (rows: unknown[]) => rows);
    t.queries.markInboundRead.mockResolvedValue([]);
    t.delta.newer.mockResolvedValue([...ROWS].reverse());
    t.delta.pending.mockResolvedValue([row(ids.typed, { body: BY_HAND, status: 'sent' })]);
    t.sync.page.mockResolvedValue(ROWS);
    t.sync.tombstones.mockResolvedValue([]);
    const hits = ROWS.map((r) => ({ ...r, display_name: 'أم ريم' }));
    t.search.rows.mockResolvedValue(hits);
    t.messageSearch.search.mockResolvedValue(hits);
    vi.spyOn(t.app.get(DB), 'from').mockImplementation(() => quoted([quote]) as never);
  });

  const read = async (token: Token, url: string) => {
    const res = await t.call({ method: 'GET', url, token });
    expect([url, res.statusCode]).toEqual([url, 200]);
    return res;
  };

  it.each(Object.entries(PLACES))(
    'the %s: none for a teacher, all for the office',
    async (_, url) => {
      const mine = (await read('teacher', url('teacher'))).body;
      expect([mine.includes('120'), mine.includes('/pay/')]).toEqual([false, false]);
      for (const token of ['admin', 'sales'] as const) {
        const all = (await read(token, url(token))).body;
        expect([token, all.includes('120'), all.includes(ADDRESS)]).toEqual([token, true, true]);
      }
    },
  );

  it('the other messages stay, and an answer to a hidden one quotes nothing', async () => {
    for (const place of ['page', 'delta', 'sync'] as const) {
      const { messages } = (await read('teacher', PLACES[place]('teacher'))).json();
      const shown = messages.map((m: { id: string; reply_to: unknown }) => [m.id, m.reply_to]);
      expect([place, shown]).toEqual([place, [[id(ids.plain), { unavailable: true }]]]);
    }
  });

  it('the sync names the hidden rows as gone, so a phone that stored them drops them', async () => {
    const body = (await read('teacher', '/threads/sync')).json();
    expect(body.gone).toEqual([id(ids.renewal), id(ids.typed)]);
  });

  it.each(['120 ر.س', 'رابط دفع', 'pay/kkk'])(
    'a teacher who searches «%s» finds nothing',
    async (q) => {
      for (const url of Object.values(found('teacher', q)))
        expect((await read('teacher', url)).json().items).toEqual([]);
      for (const url of Object.values(found('sales', q)))
        expect((await read('sales', url)).json().items).toHaveLength(1);
    },
  );
});
