import { render, screen, within } from '@testing-library/react-native';
import { StyleSheet, useColorScheme } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { palette } from '../../../../theme';
import { BookRefusedShowcase } from './BookRefused.showcase';

jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: jest.fn(() => 'light'),
}));
const scheme = jest.mocked(useColorScheme);

const FRAMES = [
  ['rtl', 360],
  ['rtl', 390],
  ['ltr', 360],
  ['ltr', 390],
] as const;

test.each(['light', 'dark'] as const)('%s: its line in both directions and widths', async (is) => {
  scheme.mockReturnValue(is);
  await render(<BookRefusedShowcase />);
  FRAMES.forEach(([direction, width]) => {
    const frame = screen.getByTestId(`showcase-${direction}-${width}`);
    expect(StyleSheet.flatten(frame.props.style)).toMatchObject({ direction, width });
    const line = within(frame).getByText(t.bookRoom.toggle.refused);
    expect(line.props.accessibilityLiveRegion).toBe('polite');
    expect(palette[is]).toMatchObject({ onInverse: StyleSheet.flatten(line.props.style).color });
    expect(within(frame).queryAllByRole('button')).toEqual([]);
  });
});
