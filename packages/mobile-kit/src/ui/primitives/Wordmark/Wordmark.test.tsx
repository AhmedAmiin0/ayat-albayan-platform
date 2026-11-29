import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { type } from '../../../theme';
import { Wordmark } from './Wordmark';

const TITLE = 'Ayat Al-Bayan';
const NAME = 'آيات البيان';

const styleOf = (text: string) => StyleSheet.flatten(screen.getByText(text).props.style);

test('one header for screen readers, named by both lines', async () => {
  await render(<Wordmark title="Ayat Al-Bayan" subtitle="آيات البيان" color="#000" />);
  expect(screen.getByRole('header')).toBeTruthy();
  expect(screen.getByLabelText('Ayat Al-Bayan، آيات البيان')).toBeTruthy();
});

test('the Latin title is large and tight; the Arabic line has no letter spacing', async () => {
  await render(<Wordmark title={TITLE} subtitle={NAME} color="#111" />);
  expect(styleOf(TITLE)).toMatchObject({ fontSize: 30, letterSpacing: -0.6, color: '#111' });
  expect(styleOf(NAME).letterSpacing).toBeUndefined();
  expect(styleOf(NAME)).toMatchObject({ fontFamily: type.display, fontSize: type.size.lg });
});

test('before the fonts load the Arabic line uses the platform face', async () => {
  await render(<Wordmark title={TITLE} subtitle={NAME} color="#111" fontsLoaded={false} />);
  expect(styleOf(NAME).fontFamily).toBeUndefined();
});
