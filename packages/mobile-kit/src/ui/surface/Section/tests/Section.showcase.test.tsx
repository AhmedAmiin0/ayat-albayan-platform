import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { SectionShowcase } from '../Section.showcase';

test('both directions: a header over one card of rows, the pressable rows 56pt buttons', async () => {
  await render(<SectionShowcase />);
  expect(screen.getAllByRole('header', { name: t.theme.label })).toHaveLength(2);
  expect(screen.getByTestId('showcase-rtl')).toHaveStyle({ borderRadius: 20 });
  expect(StyleSheet.flatten(screen.getByTestId('showcase-ltr-frame').props.style)).toMatchObject({
    direction: 'ltr',
  });
  const rows = screen.getAllByRole('button', { name: new RegExp(t.theme.dark) });
  expect(rows).toHaveLength(2);
  rows.forEach((row) => expect(row).toHaveStyle({ minHeight: 56 }));
  expect(rows[0]?.props.accessibilityHint).toBe(t.common.more);
});

test('a press on a row selects it, the plain row stays text', async () => {
  await render(<SectionShowcase />);
  const [dark] = screen.getAllByRole('button', { name: new RegExp(t.theme.dark) });
  if (dark) await fireEvent.press(dark);
  expect(screen.getAllByText(t.common.saved).length).toBeGreaterThan(0);
  expect(screen.queryByRole('button', { name: new RegExp(t.theme.auto) })).toBeNull();
});
