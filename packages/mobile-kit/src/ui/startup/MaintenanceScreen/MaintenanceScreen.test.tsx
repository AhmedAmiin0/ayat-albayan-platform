import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../lib/i18n/i18n';
import { type } from '../../../theme';
import { MaintenanceScreen } from './MaintenanceScreen';

const S = t.maintenance;

async function open(kind: 'maintenance' | 'down' | 'update', checking = false) {
  const onRetry = jest.fn();
  await render(<MaintenanceScreen kind={kind} checking={checking} onRetry={onRetry} fontsLoaded />);
  await act(async () => undefined); // Reduce Motion is read asynchronously
  return onRetry;
}

test.each([
  { kind: 'maintenance', words: S.planned, dots: 0 },
  { kind: 'down', words: S.outage, dots: 3 },
  { kind: 'update', words: S.update, dots: 0 },
] as const)('$kind: its title (a header), body, and $dots gold dots', async ({ kind, words, dots }) => {
  await open(kind);
  expect(screen.getByRole('header', { name: words.title })).toBeTruthy();
  expect(screen.getByText(words.body)).toBeTruthy();
  expect(screen.queryAllByTestId('connecting-dot', { includeHiddenElements: true })).toHaveLength(dots);
});

test('one button asks again; it reads «جارٍ التحقق…» while a check runs', async () => {
  const onRetry = await open('down');
  await fireEvent.press(screen.getByRole('button', { name: S.retry }));
  expect(onRetry).toHaveBeenCalledTimes(1);
  await open('maintenance', true);
  expect(screen.getByRole('button', { name: S.checking })).toBeTruthy();
});

test('the update cover offers only the store button, even while a check runs', async () => {
  const onRetry = await open('update', true);
  await fireEvent.press(screen.getByRole('button', { name: S.updateButton }));
  expect(onRetry).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('button', { name: S.checking })).toBeNull();
});

test('before the fonts load, the title takes the system font', async () => {
  await render(
    <MaintenanceScreen kind="down" checking={false} onRetry={jest.fn()} fontsLoaded={false} />,
  );
  await act(async () => undefined);
  expect(screen.getByRole('header', { name: S.outage.title })).not.toHaveStyle({
    fontFamily: type.display,
  });
});
