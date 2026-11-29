import { fireEvent, screen } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { dayLabel } from '@/calendar';
import { OpenPackageError } from '@/subscribe/OpenPackageError';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
mockApi.onRead(async () => ({ subscriptionId: 'x', block: null, lessons: 0 }));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const ID = '5b000000-0000-4000-8000-000000000001';

test('409 duplicate_open_package: «already open» and a button that opens it', async () => {
  const onOpen = jest.fn();
  const error = new ApiError(409, {
    code: 'duplicate_open_package',
    message: 'duplicate_open_package',
    id: ID,
  });
  await renderWithQuery(<OpenPackageError error={error} text="x" onOpen={onOpen} />);
  expect(screen.getByText(t.openPackage.duplicate)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.openPackage.open }));
  expect(onOpen).toHaveBeenCalledWith(ID);
});

test('any other failure: the screen’s own text, no button', async () => {
  await renderWithQuery(
    <OpenPackageError
      error={new ApiError(400, { code: 'x' })}
      text="تعذّر الحفظ"
      onOpen={jest.fn()}
    />,
  );
  expect(screen.getByText('تعذّر الحفظ')).toBeTruthy();
  expect(screen.queryByRole('button')).toBeNull();
});

describe('400 renewal_overlaps_current', () => {
  const overlap = (extra: Record<string, unknown>) =>
    new ApiError(400, { code: 'renewal_overlaps_current', from: '2026-12-10', ...extra });
  const o = t.openPackage;
  const day = (date: string) => dayLabel(date);
  const cancelUnpaid = () => ({
    cancel: jest.fn(() => jest.fn().mockResolvedValue({})),
    stale: [],
    onDone: jest.fn(),
  });

  test('an unpaid package: its words, «start from» sets the day, «cancel» opens the flow', async () => {
    const onStartFrom = jest.fn();
    const cancel = cancelUnpaid();
    const error = overlap({ id: ID, status: 'unpaid', until: '2026-12-09' });
    await renderWithQuery(
      <OpenPackageError
        error={error}
        text="x"
        onOpen={jest.fn()}
        {...{ onStartFrom }}
        cancelUnpaid={cancel}
      />,
    );
    const words = o.overlapUnpaid
      .replace('{until}', day('2026-12-09'))
      .replace('{from}', day('2026-12-10'));
    expect(screen.getByText(words)).toBeTruthy();
    await fireEvent.press(
      screen.getByRole('button', { name: o.startFrom.replace('{from}', day('2026-12-10')) }),
    );
    expect(onStartFrom).toHaveBeenCalledWith('2026-12-10');
    await fireEvent.press(screen.getByRole('button', { name: o.cancelUnpaid }));
    expect(screen.getByText(t.subscriptions.cancel.body)).toBeTruthy();
  });

  test('a running package: «until» and «from», no cancel', async () => {
    const error = overlap({ id: ID, status: 'active', until: '2026-12-09' });
    await renderWithQuery(
      <OpenPackageError
        error={error}
        text="x"
        onOpen={jest.fn()}
        onStartFrom={jest.fn()}
        cancelUnpaid={cancelUnpaid()}
      />,
    );
    const words = o.overlap
      .replace('{until}', day('2026-12-09'))
      .replace('{from}', day('2026-12-10'));
    expect(screen.getByText(words)).toBeTruthy();
    expect(screen.queryByRole('button', { name: o.cancelUnpaid })).toBeNull();
  });

  test('no «until»: the from-only words; no start action without a setter', async () => {
    await renderWithQuery(<OpenPackageError error={overlap({})} text="x" onOpen={jest.fn()} />);
    expect(screen.getByText(o.overlapFrom.replace('{from}', day('2026-12-10')))).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });
});

test('409 duplicate: «cancel the unpaid package» sits beside «open»', async () => {
  const error = new ApiError(409, { code: 'duplicate_open_package', id: ID });
  const cancelUnpaid = { cancel: jest.fn(), stale: [], onDone: jest.fn() };
  await renderWithQuery(
    <OpenPackageError error={error} text="x" onOpen={jest.fn()} cancelUnpaid={cancelUnpaid} />,
  );
  expect(screen.getByRole('button', { name: t.openPackage.open })).toBeTruthy();
  expect(screen.getByRole('button', { name: t.openPackage.cancelUnpaid })).toBeTruthy();
});
