import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { shape } from '../../../../theme';
import { OpeningLinkScreen } from '../OpeningLinkScreen';

const L = t.appLinks;

test('says what is opening, aloud too, above the placeholder', async () => {
  await render(<OpeningLinkScreen text={L.openingLesson} onHome={jest.fn()} />);
  expect(screen.getByText(L.openingLesson).props.accessibilityLiveRegion).toBe('polite');
  expect(screen.getByTestId('skeleton-card', { includeHiddenElements: true })).toBeTruthy();
});

test('the one button leaves for home, with a full touch target', async () => {
  const onHome = jest.fn();
  await render(<OpeningLinkScreen text={L.openingMeeting} onHome={onHome} />);
  const home = screen.getByRole('button', { name: L.home });
  const { minHeight } = StyleSheet.flatten(home.props.style);
  expect(Number(minHeight)).toBeGreaterThanOrEqual(shape.control.touch);
  await fireEvent.press(home);
  expect(onHome).toHaveBeenCalledTimes(1);
});
