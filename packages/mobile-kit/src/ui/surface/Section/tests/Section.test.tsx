import { render, screen } from '@testing-library/react-native';
import { StyleSheet, useColorScheme } from 'react-native';
import { palette, space } from '../../../../theme';
import { AppText } from '../../../primitives/AppText';
import { Section } from '../Section';

jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: jest.fn(() => 'light'),
}));
const scheme = jest.mocked(useColorScheme);

test('the title is a header above the content, a small step apart', async () => {
  await render(
    <Section title="المظهر" testID="section">
      <AppText>المحتوى</AppText>
    </Section>,
  );
  const header = screen.getByRole('header', { name: 'المظهر' });
  expect(screen.getByText('المحتوى')).toBeTruthy();
  expect(header).toBeTruthy();
  expect(screen.getByTestId('section')).toHaveStyle({ gap: space[2] });
});

test('dark: the heading takes the dark ink-2', async () => {
  scheme.mockReturnValue('dark');
  await render(<Section title="اللغة">{null}</Section>);
  const header = screen.getByRole('header', { name: 'اللغة' });
  expect(StyleSheet.flatten(header.props.style).color).toBe(palette.dark.ink2);
});
