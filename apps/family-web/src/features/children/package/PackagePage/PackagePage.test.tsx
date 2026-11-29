import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { portalApi, home, kid } from '@ab/web-kit/testing';
import { renderAt } from '@/test/render-at';
import { PackagePage } from './PackagePage';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const reads = () =>
  mockApi
    .reads()
    .map((r): [string] => [r.path])
    .map(([path]) => String(path));

beforeEach(() => {
  mockApi.reset('read');
  mockApi.onRead(byPath(portalApi()));
});

describe('«الباقة» on its own page', () => {
  it("a guardian: the child's package, the amount due, back to the child's page", async () => {
    renderAt(<PackagePage home={home()} studentId="s2" />, '/package/s2');
    const title = `${t.portal.packageTab} · يوسف`;
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeTruthy();
    expect(await screen.findByText(t.portal.amountDue)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'يوسف' }).getAttribute('href')).toBe('/children/s2');
    expect(reads()).toContain('/portal/students/s2/package');
  });

  it("a child's own login: no «الباقة» heading and the package is never read", async () => {
    const own = kid();
    renderAt(<PackagePage home={home({ kind: 'student', students: [own] })} studentId="s1" />);
    expect(await screen.findByRole('heading', { level: 1, name: own.name })).toBeTruthy();
    expect(screen.getByText(t.portal.packageEmpty)).toBeTruthy();
    expect(screen.getByRole('link', { name: t.portal.app.tabs.home }).getAttribute('href')).toBe(
      '/portal',
    );
    expect(reads().some((path) => path.endsWith('/package'))).toBe(false);
  });

  it('an adult who is their own student sees their package', async () => {
    const own = kid({ contact_is_self: true });
    renderAt(<PackagePage home={home({ kind: 'student', students: [own] })} studentId="s1" />);
    expect(await screen.findByText(t.portal.amountDue)).toBeTruthy();
  });

  it('a student the login does not have: «not found»', async () => {
    renderAt(<PackagePage home={home()} studentId="nobody" />);
    expect(await screen.findByText(t.common.notFound)).toBeTruthy();
    expect(reads()).toHaveLength(0);
  });
});
