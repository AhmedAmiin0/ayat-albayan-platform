import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { PickSheet } from '@/inbox/leads/crm/contacts/parts/PickSheet';
import type { PickRead } from '@/inbox/leads/crm/contacts/parts/PickSheet/PickSheet.types';

const CHOICE = { value: 'a', label: 'إعلان' };

function sheetWith(read: PickRead | undefined, choices = [CHOICE]) {
  return renderWithQuery(
    <PickSheet
      open
      title="وسم"
      testID="pick"
      choices={choices}
      confirm={t.common.add}
      read={read}
      onConfirm={jest.fn()}
      onClose={jest.fn()}
    />,
  );
}

test('a read on its way: loading, never «no choices»', async () => {
  await sheetWith({ state: 'loading', onRetry: jest.fn() }, []);
  expect(screen.getByTestId('skeleton-card', { includeHiddenElements: true })).toBeTruthy();
  expect(screen.queryByText(t.crm.contacts.phone.noChoices)).toBeNull();
});

test('a failed read says so and retries; no «no choices» either', async () => {
  const onRetry = jest.fn();
  await sheetWith({ state: 'failed', onRetry }, []);
  expect(screen.getByText(t.common.loadFailed)).toBeTruthy();
  expect(screen.queryByText(t.crm.contacts.phone.noChoices)).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: t.mobile.retry }));
  expect(onRetry).toHaveBeenCalledTimes(1);
});

test('«no choices» only after a finished empty read', async () => {
  await sheetWith({ state: 'done', onRetry: jest.fn() }, []);
  expect(screen.getByText(t.crm.contacts.phone.noChoices)).toBeTruthy();
  expect(screen.queryByTestId('skeleton-card', { includeHiddenElements: true })).toBeNull();
});

test('choices known without a read show at once', async () => {
  await sheetWith(undefined);
  expect(screen.getByRole('radio', { name: CHOICE.label })).toBeTruthy();
  expect(screen.queryByTestId('skeleton-card', { includeHiddenElements: true })).toBeNull();
});
