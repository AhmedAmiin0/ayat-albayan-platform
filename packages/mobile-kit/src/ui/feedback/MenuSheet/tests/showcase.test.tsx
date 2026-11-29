import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { MenuSheetShowcase } from '../MenuSheet.showcase';

const A = t.studentChannel.actions;
const KEYS = ['rtl', 'ltr'];

test.each(KEYS)(
  'the «%s» menu opens from a button of at least 44pt and a row closes it',
  async (key) => {
    await render(<MenuSheetShowcase />);
    expect(screen.queryByTestId(`showcase-${key}`)).toBeNull();
    const opener = screen.getByRole('button', { name: `${A.menu} ${key}` });
    expect(StyleSheet.flatten(opener.props.style).minHeight).toBeGreaterThanOrEqual(44);
    await fireEvent.press(opener);
    expect(screen.getByTestId(`showcase-${key}`)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: A.edit }));
    expect(screen.queryByTestId(`showcase-${key}`)).toBeNull();
  },
);

test('the ltr menu lays out left to right; its scrim cancels it', async () => {
  await render(<MenuSheetShowcase />);
  expect(StyleSheet.flatten(screen.getByTestId('showcase-ltr-frame').props.style)).toMatchObject({
    direction: 'ltr',
  });
  await fireEvent.press(screen.getByRole('button', { name: `${A.menu} ltr` }));
  expect(screen.getAllByRole('button', { name: A.deleteForAll })).toHaveLength(1);
  await fireEvent.press(screen.getByRole('button', { name: t.common.cancel, hidden: true }));
  expect(screen.queryByTestId('showcase-ltr')).toBeNull();
});
