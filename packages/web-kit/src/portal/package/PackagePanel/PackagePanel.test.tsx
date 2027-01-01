import { intlLocale } from '@ab/core';
import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { moneyText } from '@ab/web-kit/lib/money-text';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { locale } from '@ab/web-kit/lib/i18n/locale';
import { PackagePanel } from './PackagePanel';
import { kid, packageView } from '@ab/web-kit/portal/portal.fixtures';
import { renderPortal } from '@ab/web-kit/portal/portal.render';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const day = (iso: string) =>
  new Intl.DateTimeFormat(intlLocale(locale), { dateStyle: 'medium', timeZone: 'UTC' }).format(
    new Date(`${iso}T00:00:00Z`),
  );

describe('PackagePanel «الباقة» (guardian / adult)', () => {
  afterEach(() => mockApi.reset('read'));

  it('name, «8 من 12», dates, status, the amount due, payments and the transfer text', async () => {
    mockApi.onRead(() => packageView());
    renderPortal(<PackagePanel student={kid()} />);
    expect(await screen.findByText(t.enums.packageSize['12'])).toBeTruthy();
    expect(screen.getByText('8 من 12')).toBeTruthy();
    expect(screen.getByText(day('2026-11-01'))).toBeTruthy();
    expect(screen.queryByText('2026-11-01')).toBeNull();
    expect(screen.getByText(t.portal.packageStatus.active)).toBeTruthy();
    expect(screen.getByText(moneyText(150, 'SAR'))).toBeTruthy();
    expect(screen.getByText(moneyText(300, 'SAR'))).toBeTruthy();
    expect(screen.getByText('تحويل بنكي إلى الحساب 0000')).toBeTruthy();
    expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/portal/students/s1/package' });
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('nothing owed, no payments, empty instructions: those parts are hidden', async () => {
    const base = packageView();
    const pkg = base.package && { ...base.package, amount_due: null, renews_on: null };
    mockApi.onRead(() => ({ package: pkg, payments: [], payment_instructions: ' ' }));
    renderPortal(<PackagePanel student={kid()} />);
    expect(await screen.findByText(t.portal.remaining)).toBeTruthy();
    const { amountDue, payments, paymentInstructions, renewsOn } = t.portal;
    for (const hidden of [amountDue, payments, paymentInstructions, renewsOn]) {
      expect(screen.queryByText(hidden)).toBeNull();
    }
  });

  it('a payment made after midnight in the student’s zone shows that day, not the UTC one', async () => {
    const base = packageView();
    const late = { amount: 100, currency: 'SAR', kind: 'payment', paid_at: '2026-10-02T22:30:00Z' };
    mockApi.onRead(() => ({ ...base, payments: [late] }));
    renderPortal(<PackagePanel student={{ ...kid(), tz: 'Asia/Riyadh' }} />);
    expect(await screen.findByText(day('2026-10-03'))).toBeTruthy();
    expect(screen.queryByText(day('2026-10-02'))).toBeNull();
  });

  it('no package: the empty state, with no link to chat on WhatsApp', async () => {
    mockApi.onRead(() => ({ package: null }));
    renderPortal(<PackagePanel student={kid()} />);
    expect(await screen.findByText(t.portal.packageEmpty)).toBeTruthy();
    expect(screen.queryByRole('link')).toBeNull();
  });
});
