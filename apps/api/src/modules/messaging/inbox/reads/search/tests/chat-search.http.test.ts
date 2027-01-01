import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PHONE } from '@/modules/messaging/inbox/inbox.fakes';
import { inboxApp } from '@/modules/messaging/inbox/test-app';
import { refUrl } from '@/modules/messaging/inbox/teacher-ref.fakes';
import { AT_THE_EDGE, DIGITS, OLD_FILE, TYPED } from './search.fakes';

type App = Awaited<ReturnType<typeof inboxApp>>;
const OTHER = '+966559999999';
const ME = { id: 'tch-1', display_name_ar: 'أبرار', phone_e164: '+201001234567' };
const url = (phone: string, query: string) =>
  `/threads/${encodeURIComponent(phone)}/search?${query}`;
const row = (n: number, over: object = {}) => ({
  id: `b0000000-0000-4000-8000-00000000000${n}`,
  created_at: `2026-10-0${n}T10:00:00.000Z`,
  body: 'رابط الحلقة',
  media_name: null,
  template_key: null,
  ...over,
});

// Search inside a chat has the same visibility as reading it.
describe('GET /threads/:phone/search', () => {
  let t: App;
  beforeAll(async () => {
    t = await inboxApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.resetAllMocks();
    t.teacher.teacher.mockImplementation(async (p: string) => (p === 't1' ? ME : null));
    t.teacher.phones.mockResolvedValue([PHONE]);
    t.search.rows.mockResolvedValue([row(1), row(2, { template_key: 'lesson_join_link' })]);
  });

  it('the admin searches any chat, folded, newest first, with the total', async () => {
    const res = await t.call({ method: 'GET', url: url(PHONE, `q=${encodeURIComponent('الحلقه')}`) });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ total: 2, next_cursor: null });
    expect(res.json().items.map((h: { id: string }) => h.id.at(-1))).toEqual(['2', '1']);
    expect(t.search.rows).toHaveBeenCalledWith(PHONE);
  });

  it('sales never finds a link template row (as in her pages)', async () => {
    const res = await t.call({ method: 'GET', url: url(PHONE, 'q=%D8%B1%D8%A7%D8%A8%D8%B7'), token: 'sales' });
    expect([res.statusCode, res.json().total]).toEqual([200, 1]);
  });

  it('a teacher searches their families; a chat they cannot read is 403 with no read', async () => {
    const mine = await t.call({ method: 'GET', url: refUrl(PHONE, '/search?q=x'), token: 'teacher' });
    expect(mine.statusCode).toBe(200);
    t.search.rows.mockClear();
    const other = await t.call({ method: 'GET', url: refUrl(OTHER, '/search?q=x'), token: 'teacher' });
    expect([other.statusCode, other.json().code]).toEqual([403, 'not_your_thread']);
    expect(t.search.rows).not.toHaveBeenCalled();
  });

  /** The same question from two callers: how many hits, and the first snippet. */
  const ask = async (token: 'teacher' | 'sales', q: string) => {
    const query = `q=${encodeURIComponent(q)}`;
    const to = { teacher: refUrl(PHONE, `/search?${query}`), sales: url(PHONE, query) };
    const page = (await t.call({ method: 'GET', url: to[token], token })).json();
    return [page.total, page.items[0]?.snippet];
  };

  it('a teacher who searches digits finds no number typed in a text; sales finds it', async () => {
    const body = `رقم خالتها ${TYPED} مساءً`;
    t.search.rows.mockResolvedValue([row(1, { body }), row(2, { media_name: `سجل ${TYPED}.pdf` })]);
    for (const q of DIGITS) {
      expect([q, (await ask('teacher', q))[0]]).toEqual([q, 0]);
      expect([q, (await ask('sales', q))[0]]).toEqual([q, 2]);
    }
    expect(await ask('teacher', 'خالتها')).toEqual([1, 'رقم خالتها ••• مساءً']);
    expect(await ask('teacher', 'سجل')).toEqual([1, 'سجل •••.pdf']);
  });

  it('a number at the edge of a snippet leaves no digit', async () => {
    t.search.rows.mockResolvedValue([row(1, { body: AT_THE_EDGE })]);
    expect((await ask('sales', 'الواجب'))[1]).toMatch(/05599…$/u);
    expect((await ask('teacher', 'الواجب'))[1]).not.toMatch(/\p{Nd}/u);
  });

  it('a teacher never finds an old file by its storage link, whatever digits it holds', async () => {
    t.search.rows.mockResolvedValue([row(1, OLD_FILE)]);
    expect((await ask('teacher', 'chat-media'))[0]).toBe(0);
  });

  it('a guardian is 403; a blank q, a bad cursor or a bad phone is 400', async () => {
    expect((await t.call({ method: 'GET', url: url(PHONE, 'q=x'), token: 'guardian' })).statusCode).toBe(403);
    for (const bad of [url(PHONE, 'q=%20'), url(PHONE, 'q=x&cursor=%25_%25'), url('123', 'q=x')]) {
      expect((await t.call({ method: 'GET', url: bad })).statusCode).toBe(400);
    }
    expect(t.search.rows).not.toHaveBeenCalled();
  });
});
