import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { FilterPills } from '../FilterPills';

const items = [
  { value: 'day', label: 'يوم' },
  { value: 'week', label: 'أسبوع' },
  { value: 'month', label: 'شهر' },
] as const;

const show = () =>
  render(
    <FilterPills
      dense
      role="radiogroup"
      accessibilityLabel="مدة العرض"
      items={items}
      value="week"
      onChange={jest.fn()}
    />,
  );

test('dense: tight pills a 4pt gap apart that never grow into their row', async () => {
  await show();
  const strip = screen.getByLabelText('مدة العرض');
  expect(StyleSheet.flatten(strip.props.contentContainerStyle)).toMatchObject({ gap: 4 });
  expect(StyleSheet.flatten(strip.props.contentContainerStyle).flexGrow).toBeUndefined();
  expect(StyleSheet.flatten(strip.props.style)).toMatchObject({ flexGrow: 0, flexShrink: 1 });
  expect(screen.getByRole('radio', { name: 'أسبوع' })).toHaveStyle({ paddingHorizontal: 8 });
});

test('dense pills keep the 44pt target of a radio', async () => {
  await show();
  expect(screen.getByRole('radio', { name: 'شهر' })).toHaveStyle({ minHeight: 44 });
});
