import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '@/common/auth/verify-token';
import type { OwnNumbers } from '@/modules/messaging/numbers';
import type { ThreadReads } from '@/modules/messaging/inbox/reads/thread-reads';
import type {
  MessageSearchRepo,
  MessageSearchRow,
} from '@/modules/messaging/inbox/reads/search/message-search.repo';
import { MessageSearchService } from '@/modules/messaging/inbox/reads/search/message-search.service';
import { AT_THE_EDGE, DIGITS, OLD_FILE, TYPED } from './search.fakes';

const OWN = '+966500000009';
const FAMILY = '+966500000001';
const user = (role: AuthUser['role']): AuthUser => ({ id: 'u1', email: null, role });
const AT = '2026-10-01T09:30:00.123456+00:00';
const ID = 'b1111111-1111-4111-8111-111111111111';
const MINE = { teacherId: 't', teacherName: 'x', phones: new Set([FAMILY]), ownPhone: null };

function setup() {
  const reads = { salesScope: vi.fn(async () => null), scope: vi.fn(async () => null) };
  const repo = { search: vi.fn(async (): Promise<MessageSearchRow[]> => []) };
  const own = { phones: vi.fn(async () => new Set([OWN])) };
  const service = new MessageSearchService(
    reads as unknown as ThreadReads,
    repo as unknown as MessageSearchRepo,
    own as unknown as OwnNumbers,
  );
  return { reads, repo, service };
}

describe('MessageSearchService scopes (same as reading each chat)', () => {
  let t: ReturnType<typeof setup>;
  beforeEach(() => {
    t = setup();
  });

  it('the admin searches every chat but the academy own numbers', async () => {
    await t.service.search({ q: 'درس', cursor: `${AT}_${ID}` }, user('admin'));
    expect(t.repo.search).toHaveBeenCalledWith({
      q: 'درس', phones: null, hide: [OWN], skipTemplates: [], before: { at: AT, id: ID }, limit: 30,
    });
  });

  it('sales searches every chat without the two link templates', async () => {
    t.reads.salesScope.mockResolvedValueOnce({} as never);
    await t.service.search({ q: 'درس' }, user('sales'));
    expect(t.repo.search).toHaveBeenCalledWith(expect.objectContaining({
      phones: null, hide: [OWN], before: null,
      skipTemplates: ['lesson_feedback_request', 'lesson_join_link'],
    }));
    expect(t.reads.scope).not.toHaveBeenCalled();
  });

  it('a teacher searches only her scope; an empty scope reads nothing', async () => {
    t.reads.scope.mockResolvedValueOnce(MINE as never);
    await t.service.search({ q: 'درس' }, user('teacher'));
    const mine = expect.objectContaining({ phones: [FAMILY], skipTemplates: [] });
    expect(t.repo.search).toHaveBeenCalledWith(mine);
    t.repo.search.mockClear();
    t.reads.scope.mockResolvedValueOnce({ ...MINE, phones: new Set() } as never);
    expect(await t.service.search({ q: 'درس' }, user('teacher'))).toEqual({ items: [], next_cursor: null });
    expect(t.repo.search).not.toHaveBeenCalled();
  });

  it('an assistant gets 403 and an unlinked teacher 404, with no search', async () => {
    t.reads.scope.mockRejectedValueOnce(new ForbiddenException());
    await expect(t.service.search({ q: 'درس' }, user('assistant'))).rejects.toBeInstanceOf(ForbiddenException);
    t.reads.scope.mockRejectedValueOnce(new NotFoundException({ code: 'teacher_not_linked' }));
    await expect(t.service.search({ q: 'درس' }, user('teacher'))).rejects.toBeInstanceOf(NotFoundException);
    expect(t.repo.search).not.toHaveBeenCalled();
  });
});

const row = (n: number, over: Partial<MessageSearchRow>): MessageSearchRow => ({
  id: `b0000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
  created_at: AT,
  body: null,
  media_name: null,
  template_key: null,
  direction: 'outbound',
  media_mime: null,
  phone_e164: FAMILY,
  display_name: 'ولي أمر تجريبي',
  ...over,
});

describe('MessageSearchService: a teacher learns no number from hit or no hit (R-TCH-03)', () => {
  /** The same rows asked for by the two callers. */
  async function snippets(role: 'teacher' | 'admin', q: string, rows: MessageSearchRow[]) {
    const t = setup();
    t.reads.scope.mockResolvedValue((role === 'teacher' ? MINE : null) as never);
    t.repo.search.mockResolvedValue(rows);
    const page = await t.service.search({ q }, user(role));
    return { cursor: page.next_cursor, found: page.items.map((hit) => hit.snippet) };
  }

  it('a teacher who searches digits finds no number typed in a text; the admin finds it', async () => {
    const body = `رقم خالتها ${TYPED} مساءً`;
    const rows = [row(1, { body }), row(2, { media_name: `سجل ${TYPED}.pdf` })];
    for (const q of DIGITS) {
      expect([q, await snippets('teacher', q, rows)]).toEqual([q, { cursor: null, found: [] }]);
      expect([q, (await snippets('admin', q, rows)).found.length]).toEqual([q, 2]);
    }
    expect((await snippets('teacher', 'خالتها', rows)).found).toEqual(['رقم خالتها ••• مساءً']);
  });

  it('a number at the edge of a snippet leaves no digit', async () => {
    const rows = [row(1, { body: AT_THE_EDGE })];
    expect((await snippets('admin', 'الواجب', rows)).found[0]).toMatch(/05599…$/u);
    expect((await snippets('teacher', 'الواجب', rows)).found[0]).not.toMatch(/\p{Nd}/u);
  });

  it('a teacher never finds an old file by its storage link, whatever digits it holds', async () => {
    expect((await snippets('teacher', 'chat-media', [row(1, OLD_FILE)])).found).toEqual([]);
  });

  it('a page whose hits are all hidden still goes on after its last raw row', async () => {
    const rows = Array.from({ length: 31 }, (_, n) => row(n, { body: TYPED }));
    const page = await snippets('teacher', TYPED, rows);
    expect(page).toEqual({ cursor: `${AT}_${row(29, {}).id}`, found: [] });
  });
});
