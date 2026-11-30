import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { thread } from '@/features/messaging/inbox/testing/inbox-fixture';
import { InboxModeContext } from '@/features/messaging/inbox/shared/mode';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { SalesChatActions } from '@/features/sales/sales-money/SalesChatActions/SalesChatActions';
import { OPEN_SUB, student } from '@/features/sales/sales-money/sales-money-fixture';
import { byPath, mockCall } from '@ab/testing/mock-call';

// sales.renew_any (docs/16 row 38): the family view lists a child not hers (mine: false).
const apiFetch = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: [], can: () => false }),
}));

const FAMILY = thread({
  guardian_id: 'g-1',
  lead_id: null,
  lead_status: null,
  guardian_name: 'أم سهيلة',
});

describe('the sales chat actions for a child not hers', () => {
  afterEach(() => apiFetch.mockReset());

  it('«جدّد الاشتراك», «اشتراك جديد», «سجّل تحويلًا بنكيًا» and «أيام الحلقات» appear; no trial date', async () => {
    routeFetch(apiFetch, [
      [
        '/sales/money/family',
        { students: [student({ mine: false, renew_due: true, open: [OPEN_SUB] })] },
      ],
    ]);
    renderWithClient(
      <InboxModeContext.Provider value="sales">
        <SalesChatActions thread={FAMILY} />
      </InboxModeContext.Provider>,
    );
    expect(await screen.findByRole('button', { name: t.students.renew })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.common.more }));
    expect(screen.getByRole('button', { name: t.salesMoney.newSubscription })).toBeTruthy();
    expect(screen.getByRole('button', { name: t.salesMoney.recordTransfer })).toBeTruthy();
    // Its weekly days too, like her own children's.
    expect(screen.getByRole('button', { name: t.booking.courseDays })).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.trialDate.action })).toBeNull();
  });
});
