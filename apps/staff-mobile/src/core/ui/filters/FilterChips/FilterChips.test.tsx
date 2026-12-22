import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { FilterChips } from './FilterChips';

test('no active filter: nothing is drawn', async () => {
  await render(<FilterChips chips={[]} />);
  expect(screen.queryByTestId('filter-chips')).toBeNull();
});

test('each active filter is a chip whose ✕ clears that filter only', async () => {
  const channel = jest.fn();
  const person = jest.fn();
  const chips = [
    { key: 'channel', label: 'واتساب', onClear: channel },
    { key: 'person', label: 'مريم', onClear: person },
  ];
  await render(<FilterChips chips={chips} />);
  expect(screen.getByText('واتساب ✕')).toBeTruthy();
  const name = t.mobile.filters.remove.replace('{name}', 'مريم');
  await fireEvent.press(screen.getByRole('button', { name }));
  expect(person).toHaveBeenCalledTimes(1);
  expect(channel).not.toHaveBeenCalled();
});

test('one row that never grows into the list below it', async () => {
  await render(<FilterChips chips={[{ key: 'a', label: 'أ', onClear: jest.fn() }]} />);
  expect(screen.getByTestId('filter-chips')).toHaveStyle({ flexGrow: 0, flexShrink: 0 });
});
