import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { template } from '@/features/messaging/inbox/testing/inbox-fixture';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { numberView } from '@/features/messaging/numbers/numbers.fixture';
import { t } from '@ab/web-kit';
import { LINES } from './lines/template-lines-fixture';
import { TemplateHealth } from './TemplateHealth';
import { byPath, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({
    permissions: ['settings.read'],
    can: (p: string) => p === 'settings.read',
  }),
}));

const s = t.templates.sendFrom;
const st = t.enums.templateStatus;
const NAME = t.templates.names.booking_confirmation_plain;
const uuid = (end: string) => `00000000-0000-4000-8000-00000000000${end}`;
const ID = { a: uuid('a'), b: uuid('b'), c: uuid('c'), d: uuid('d') };
const NUMBERS = [
  numberView({ id: ID.a, label: 'Line A' }),
  numberView({ id: ID.b, label: 'Line B', is_default: false, fallback_rank: 1 }),
  numberView({ id: ID.c, label: 'Line C', is_default: false, fallback_rank: 2 }),
  numberView({ id: ID.d, label: 'Line D', is_default: false, fallback_rank: 3 }),
];
const at = { last_checked_at: null, last_error: null };
const BOOKING = template({
  number_id: ID.b,
  numbers: [
    { number_id: ID.b, status: 'pending', ...at },
    { number_id: ID.c, status: 'rejected', ...at },
  ],
});
const chip = (label: string, status: string) =>
  s.approvalChip.replace('{label}', label).replace('{status}', status);

afterEach(() => apiFetch.mockReset());

describe('template health — «يُرسل من» read-only', () => {
  it('shows the number as text (no select) and one chip per number with its state', async () => {
    routeFetch(apiFetch, [
      ['/admin/numbers', NUMBERS],
      ['/messaging/templates/lines', LINES],
      ['/messaging/templates', [BOOKING]],
    ]);
    renderWithClient(<TemplateHealth headingId="h" />);
    const list = within(
      await screen.findByRole('list', { name: s.approvalsFor.replace('{name}', NAME) }),
    );
    expect(screen.queryByRole('combobox', { name: s.labelFor.replace('{name}', NAME) })).toBeNull();
    expect(
      screen.getAllByText(
        s.option.replace('{label}', 'Line B').replace('{role}', t.numbers.purpose.notifications),
      ).length,
    ).toBeGreaterThan(0);
    expect(list.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      t.notificationRules.approval.some,
      chip('Line B', st.pending),
      chip('Line A', st.approved),
      chip('Line C', st.rejected),
      chip('Line D', s.notSynced),
    ]);
  });

  it('an older API (no number_id, no numbers[]) shows the role default and no chips', async () => {
    routeFetch(apiFetch, [
      ['/admin/numbers', NUMBERS],
      ['/messaging/templates/lines', LINES],
      ['/messaging/templates', [template()]],
    ]);
    renderWithClient(<TemplateHealth headingId="h" />);
    expect((await screen.findAllByText(s.roleDefault)).length).toBeGreaterThan(0);
    expect(screen.queryByRole('list', { name: s.approvalsFor.replace('{name}', NAME) })).toBeNull();
  });
});
