import { describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '@/common/auth/verify-token';
import { AutomaticLinks } from '@/modules/finance/stripe/links/automatic';
import type { AutomaticLinksRepo } from '@/modules/finance/stripe/links/automatic/automatic-links.repo';
import { linkRow } from '@/modules/finance/stripe/testing/stripe-mocks.fakes';
import type { SalesMoneyScope } from '@/modules/sales/sales-money';

const link = linkRow();
const HERS: AuthUser = { id: 'sales', email: null, role: 'sales', permissions: [] };
const RENEWS_ANY: AuthUser = { ...HERS, permissions: ['sales.renew_any'] };

function setup(input: { owns: string[] | null; automatic?: boolean }) {
  const repo = { has: vi.fn(async () => input.automatic ?? true), list: vi.fn(async () => [link]) };
  const owned = input.owns && { studentIds: input.owns };
  const scope = { ownership: vi.fn(async () => owned) };
  const links = new AutomaticLinks(
    repo as unknown as AutomaticLinksRepo,
    scope as unknown as SalesMoneyScope,
  );
  return { links, repo };
}

describe('AutomaticLinks.mayHandle: who may cancel a link the platform made', () => {
  it('the assistant who holds the student, and not one who holds another', async () => {
    const own = setup({ owns: [link.student_id] });
    const other = setup({ owns: ['another-student'] });
    expect(await own.links.mayHandle(link, HERS)).toBe(true);
    expect(await other.links.mayHandle(link, HERS)).toBe(false);
  });

  it('any assistant while ownership is not enforced', async () => {
    expect(await setup({ owns: null }).links.mayHandle(link, HERS)).toBe(true);
  });

  it('who may renew any student, whoever holds it', async () => {
    expect(await setup({ owns: [] }).links.mayHandle(link, RENEWS_ANY)).toBe(true);
  });

  it('nobody, when a person made the link', async () => {
    const byHand = setup({ owns: null, automatic: false });
    expect(await byHand.links.mayHandle(link, RENEWS_ANY)).toBe(false);
  });
});

describe('AutomaticLinks.beside: the list of an assistant', () => {
  const older = linkRow({ id: 'older', created_at: '2026-10-01T08:00:00Z' });
  const newer = linkRow({ id: 'newer', created_at: '2026-11-01T08:00:00Z' });

  it('her own links and the automatic ones of her students, newest first, each once', async () => {
    const { links, repo } = setup({ owns: [link.student_id] });
    repo.list.mockResolvedValue([newer, link]);
    const listed = await links.beside([link, older], HERS);
    expect(listed.map((l) => l.id)).toEqual(['newer', link.id, 'older']);
    expect(repo.list).toHaveBeenCalledWith([link.student_id]);
  });

  it('every automatic link for who may renew any student', async () => {
    const { links, repo } = setup({ owns: [] });
    await links.beside([], RENEWS_ANY);
    expect(repo.list).toHaveBeenCalledWith(null);
  });

  it('stays at 200 links', async () => {
    const { links, repo } = setup({ owns: null });
    repo.list.mockResolvedValue(Array.from({ length: 200 }, (_, i) => linkRow({ id: `a${i}` })));
    expect(await links.beside([older], HERS)).toHaveLength(200);
  });
});
