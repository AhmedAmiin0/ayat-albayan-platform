import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { t } from '@ab/mobile-kit';
import { ListEmptySlot } from '@/core/ui/feedback/ListEmptySlot';

const slot = (state: { loaded: boolean; failed: boolean }) =>
  render(<ListEmptySlot {...state} empty={<Text>empty</Text>} error={<Text>error</Text>} />);

test('no data and no error yet: the spinner', async () => {
  await slot({ loaded: false, failed: false });
  expect(screen.getByLabelText(t.common.loading)).toBeTruthy();
  expect(screen.queryByText('empty')).toBeNull();
  expect(screen.queryByText('error')).toBeNull();
});

test('a failed first load: the error', async () => {
  await slot({ loaded: false, failed: true });
  expect(screen.getByText('error')).toBeTruthy();
  expect(screen.queryByLabelText(t.common.loading)).toBeNull();
});

test('loaded: the empty note', async () => {
  await slot({ loaded: true, failed: false });
  expect(screen.getByText('empty')).toBeTruthy();
});

test('a failed refetch over loaded data keeps the empty note', async () => {
  await slot({ loaded: true, failed: true });
  expect(screen.getByText('empty')).toBeTruthy();
  expect(screen.queryByText('error')).toBeNull();
});
