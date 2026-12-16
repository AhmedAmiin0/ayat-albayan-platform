import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { pickReceipt } from '@/core/lib/receipts/receipt';
import { renderWithQuery } from '@/test/query';
import { uploadInvoice } from '@/booking/invoice/invoice-upload';
import { GroupPanel } from '@/booking/group/GroupPanel';
import type { TrialDraft } from '@/booking/trial/lib/draft';
import type { BookFailure } from '@/booking/shared/booking-errors';
import { draft, UPLOADED } from '@/booking/testing/fixtures';
import { MOTHER_SAMI, omar, sami } from '@/booking/testing/group';
import { PHOTO } from '@/booking/testing/test-utils';

jest.mock('@/core/lib/receipts/receipt', () => ({ pickReceipt: jest.fn() }));
jest.mock('@/booking/invoice/invoice-upload', () => ({ uploadInvoice: jest.fn() }));

// An upload ends after renders that changed the group: it must land on the latest draft.

const KEPT = { existingId: 'c1000000-0000-4000-8000-000000000001' };
const seen = jest.fn<undefined, [TrialDraft]>();
const finish: ((path: string) => void)[] = [];
const latest = () => seen.mock.lastCall?.[0];
const invoice = (path: string) => ({ ...UPLOADED, path, uri: PHOTO.uri });
const clearFailure = jest.fn();

function Wizard({ failure = null }: { failure?: BookFailure | null }) {
  const [d, setDraft] = useState(() => draft({ pkg: '8', invoice: UPLOADED, group: [sami, omar] }));
  seen(d);
  const update = (f: (x: TrialDraft) => Partial<TrialDraft>) =>
    setDraft((x) => ({ ...x, ...f(x) }));
  const props = { requestId: 'r', choice: KEPT, failure, clearFailure };
  return <GroupPanel draft={d} update={update} {...props} />;
}

/** The nth «take photo» still shown: a family with a file shows «retake» instead. */
async function photoFor(nth: number) {
  const button = screen.getAllByRole('button', { name: t.booking.mobile.takePhoto }).at(nth);
  if (button === undefined) throw new Error(`no take-photo button ${nth}`);
  const before = finish.length;
  await fireEvent.press(button);
  await waitFor(() => expect(finish).toHaveLength(before + 1));
}

const done = (at: number, path: string) => act(async () => finish[at]?.(path));

beforeEach(() => {
  jest.clearAllMocks();
  finish.length = 0;
  jest.mocked(pickReceipt).mockResolvedValue(PHOTO);
  jest
    .mocked(uploadInvoice)
    .mockImplementation(() => new Promise<string>((resolve) => finish.push(resolve)));
});

test('a member taken out while another family’s upload runs stays out', async () => {
  await renderWithQuery(<Wizard />);
  await photoFor(1);
  await fireEvent.press(
    screen.getByRole('button', { name: `${t.booking.removeFromLesson} — سامي` }),
  );
  await done(0, 'r/omar.jpg');
  expect(latest()?.group).toEqual([omar]);
  expect(latest()?.familyInvoices).toEqual([
    { phone: omar.guardianPhone, invoice: invoice('r/omar.jpg') },
  ]);
});

test.each([
  ['in order', [0, 1]],
  ['the other way round', [1, 0]],
] as const)('two families’ uploads ending %s keep both invoices', async (_, order) => {
  await renderWithQuery(<Wizard />);
  await photoFor(0);
  await photoFor(1);
  const paths = ['r/sami.jpg', 'r/omar.jpg'];
  for (const at of order) await done(at, paths[at] ?? '');
  const phones = (latest()?.familyInvoices ?? []).map((f) => f.phone).sort();
  expect(phones).toEqual([MOTHER_SAMI, omar.guardianPhone].sort());
  expect(latest()?.group).toEqual([sami, omar]);
});

test('an upload for a family taken out meanwhile is dropped', async () => {
  await renderWithQuery(<Wizard />);
  await photoFor(1);
  await fireEvent.press(
    screen.getByRole('button', { name: `${t.booking.removeFromLesson} — عمر` }),
  );
  await done(0, 'r/omar.jpg');
  expect(latest()?.group).toEqual([sami]);
  expect(latest()?.familyInvoices).toEqual([]);
});

test('a family’s refused file shows beside its receipt and clears when that family picks again', async () => {
  const text = t.booking.error.invoice_path;
  await renderWithQuery(<Wizard failure={{ kind: 'familyInvoice', studentId: omar.id, text }} />);
  expect(screen.getByText(text)).toBeTruthy();
  expect(screen.queryByRole('button', { name: t.booking.invoice.replace })).toBeNull();
  await photoFor(0);
  await done(0, 'r/sami.jpg');
  expect(clearFailure).not.toHaveBeenCalled();
  await photoFor(0);
  await done(1, 'r/omar.jpg');
  expect(clearFailure).toHaveBeenCalledTimes(1);
});
