import { fireEvent, render, screen } from '@testing-library/react-native';
import { ScrollView } from 'react-native';
import type { FilterPill } from '../../PillButton';
import { FilterPills } from '../FilterPills';

const items: FilterPill<string>[] = ['أ', 'ب', 'ج', 'د', 'ه'].map((label, i) => ({
  value: `s${i}`,
  label,
}));

const show = (follow: boolean) =>
  render(
    <FilterPills
      follow={follow}
      accessibilityLabel="المراحل"
      items={items}
      value="s3"
      onChange={jest.fn()}
    />,
  );

const layoutAt = (x: number) => ({ nativeEvent: { layout: { x, y: 0, width: 80, height: 44 } } });

test('follow: the row scrolls to the picked pill once it is laid out', async () => {
  const scrollTo = jest.spyOn(ScrollView.prototype, 'scrollTo').mockImplementation(() => undefined);
  await show(true);
  await fireEvent(screen.getByTestId('pill-slot-s1'), 'layout', layoutAt(100));
  expect(scrollTo).not.toHaveBeenCalled();
  await fireEvent(screen.getByTestId('pill-slot-s3'), 'layout', layoutAt(300));
  expect(scrollTo).toHaveBeenCalledWith({ x: 284, animated: false });
  scrollTo.mockRestore();
});

test('without follow the pills are not wrapped (the family app is unchanged)', async () => {
  await show(false);
  expect(screen.queryByTestId('pill-slot-s3')).toBeNull();
  expect(screen.getByRole('tab', { name: 'د' })).toBeTruthy();
});

test('follow with nothing picked wraps no pill and scrolls nowhere', async () => {
  const scrollTo = jest.spyOn(ScrollView.prototype, 'scrollTo').mockImplementation(() => undefined);
  await render(
    <FilterPills
      follow
      accessibilityLabel="المراحل"
      items={items}
      value={null}
      onChange={jest.fn()}
    />,
  );
  expect(screen.queryByTestId('pill-slot-s3')).toBeNull();
  expect(scrollTo).not.toHaveBeenCalled();
  scrollTo.mockRestore();
});
