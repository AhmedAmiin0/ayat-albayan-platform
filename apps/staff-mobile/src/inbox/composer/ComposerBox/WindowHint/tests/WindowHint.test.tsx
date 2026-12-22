import { render, screen } from '@testing-library/react-native';
import { currentServerNow, deviceNowMs, learnServerTime } from '@ab/client-core';
import { palette, t } from '@ab/mobile-kit';
import { thread } from '@/inbox/shared/thread-fixtures';
import { WindowHint } from '@/inbox/composer/ComposerBox/WindowHint/WindowHint';

const c = t.inbox.composer;
const ago = (minutes: number) => ({
  ...thread,
  last_inbound_at: new Date(currentServerNow().getTime() - minutes * 60_000).toISOString(),
});
const W = t.crm.inbox.window;
const n = (form: string, count: number) => form.replace('{n}', String(count));
const said = (hours: string, minutes: string) =>
  W.open.replace('{hours}', hours).replace('{minutes}', minutes);
const chip = (hours: string) => W.chip.replace('{hours}', hours);

test('open window: «تبقّى 21 ساعة للرد», read whole with the minutes and the template rule', async () => {
  await render(<WindowHint thread={ago(3 * 60 - 15)} />);
  expect(screen.getByText(chip(n(W.hours.other, 21)))).toBeTruthy();
  expect(screen.getByLabelText(said(n(W.hours.other, 21), n(W.minutes.other, 15)))).toBeTruthy();
  expect(screen.getByTestId('window-dot')).toHaveStyle({ backgroundColor: palette.light.ok });
});

test('under two hours left the dot turns to the act colour', async () => {
  await render(<WindowHint thread={ago(23 * 60 - 0.5)} />);
  expect(screen.getByText(chip(W.hours.one))).toBeTruthy();
  expect(screen.getByTestId('window-dot')).toHaveStyle({ backgroundColor: palette.light.act });
});

test('two hours and two minutes take the dual forms', async () => {
  await render(<WindowHint thread={ago(24 * 60 - 122)} />);
  expect(screen.getByText(chip(W.hours.two))).toBeTruthy();
  expect(screen.getByLabelText(said(W.hours.two, W.minutes.two))).toBeTruthy();
});

test('after 24 h: no hint, the reopen row over the composer says it once', async () => {
  await render(<WindowHint thread={ago(25 * 60)} />);
  expect(screen.queryByText(c.windowTemplateOnly)).toBeNull();
  expect(screen.queryByTestId('window-dot')).toBeNull();
});

test('the window is read from the server’s clock, not the phone’s', async () => {
  const phone = deviceNowMs();
  const inbound = { ...thread, last_inbound_at: new Date(phone).toISOString() };
  // The phone runs ten hours behind the server: by the server, ten hours of the window are gone.
  learnServerTime(new Date(phone + 10 * 3_600_000).toUTCString(), phone);
  await render(<WindowHint thread={inbound} />);
  expect(screen.getByText(chip(n(W.hours.other, 14)))).toBeTruthy();
  learnServerTime(new Date(phone).toUTCString(), phone);
});
