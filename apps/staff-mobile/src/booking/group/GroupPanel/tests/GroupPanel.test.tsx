import { screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { BookingModeProvider } from '@/booking/shared/booking-mode';
import { GroupPanel } from '@/booking/group/GroupPanel';
import type { GroupPanelProps } from '@/booking/group/GroupPanel/GroupPanel.types';
import { draft, UPLOADED } from '@/booking/testing/fixtures';
import { MOTHER_SAMI, omar, sami } from '@/booking/testing/group';

const KEPT = { existingId: 'c1000000-0000-4000-8000-000000000001' };
const familyLabel = (name: string) => `${t.booking.invoice.familyLabel.replace('{name}', name)} *`;
const paid = draft({ pkg: '8', invoice: UPLOADED, group: [sami, omar] });

async function panel(over: Partial<GroupPanelProps> = {}, mode: 'admin' | 'sales' = 'admin') {
  const fns = { update: jest.fn(), clearFailure: jest.fn() };
  const props = { draft: paid, ...fns, requestId: 'r', choice: KEPT, failure: null, ...over };
  await renderWithQuery(
    <BookingModeProvider value={mode}>
      <GroupPanel {...props} />
    </BookingModeProvider>,
  );
  return props;
}

test('a new lead student, or the sales mirror: no group at all', async () => {
  await panel({ choice: null });
  expect(screen.queryByText(t.booking.groupHint)).toBeNull();
  await panel({}, 'sales');
  expect(screen.queryByText(t.booking.groupHint)).toBeNull();
});

test('a paid group: one invoice per other family, and the line saying a family has none yet', async () => {
  await panel({ draft: { ...paid, familyInvoices: [{ phone: MOTHER_SAMI, invoice: UPLOADED }] } });
  expect(screen.getByText(t.booking.groupHint)).toBeTruthy();
  expect(screen.getByText(t.booking.invoice.eachFamily)).toBeTruthy();
  expect(screen.getByText(familyLabel(sami.guardianName))).toBeTruthy();
  expect(screen.getByText(familyLabel(omar.guardianName))).toBeTruthy();
  expect(screen.getByText(t.booking.error.invoice_family_missing)).toBeTruthy();
});

test('a trial group, or one family only: no family invoices', async () => {
  await panel({ draft: draft({ group: [sami] }) });
  expect(screen.getByText(t.booking.groupHint)).toBeTruthy();
  expect(screen.queryByText(t.booking.invoice.eachFamily)).toBeNull();
  await panel({ draft: draft({ pkg: '8', invoice: UPLOADED }) });
  expect(screen.queryByText(t.booking.invoice.eachFamily)).toBeNull();
});

test('the duplicate notice opens it before the child on file is chosen', async () => {
  await panel({ choice: null, failure: { kind: 'duplicate', candidates: [] } });
  expect(screen.getByText(t.booking.groupHint)).toBeTruthy();
  expect(screen.queryByText(t.booking.error.invoice_family_missing)).toBeNull();
});
