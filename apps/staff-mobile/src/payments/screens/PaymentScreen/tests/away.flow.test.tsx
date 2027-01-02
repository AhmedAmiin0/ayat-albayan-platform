import { renderApp, resetApp } from '@/test/app-router'; // first: its jest.mock calls must precede the app
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { type Href, router } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { pushInTab } from '@/core/nav/back-within';
import { payment } from '@/payments/fixtures';
import { paymentBackend } from '@/payments/testing/flow-backend';

// The answer of a save can land while the person is on another screen of the app.
const p = t.payments;
const go = (move: () => void) => act(async () => move());
/** The payment forms on the screen and behind it. */
const formsInTabs = () => screen.queryAllByLabelText(p.amount, { includeHiddenElements: true });
const students = () => fireEvent.press(screen.getByRole('button', { name: t.nav.students }));

/** The form of s1 with its save on the way, left for `href`; `under`: what it was opened from. */
async function leaveDuringSave(href: Href, under: Href[] = ['/students', '/students/s1']) {
  const { backend } = paymentBackend();
  const wire = Promise.withResolvers<unknown>();
  backend.on('POST /payments', () => wire.promise);
  const app = await renderApp({ url: '/', backend });
  for (const page of under) await go(() => router.push(page));
  await go(() => router.push('/students/payment/s1'));
  await fireEvent.changeText(await screen.findByLabelText(p.amount), '145');
  await fireEvent.press(screen.getByRole('radio', { name: t.enums.paymentMethod.wallet }));
  await fireEvent.press(screen.getByRole('button', { name: p.mobile.record }));
  await waitFor(() => expect(backend.sent('POST /payments')).toHaveLength(1));
  await go(() => router.push(href));
  return { app, backend, wire };
}

beforeEach(resetApp);

test('booked while a page of another tab is open: that page stays; the form closes once she is back', async () => {
  const { app, backend, wire } = await leaveDuringSave('/more/teachers');
  await go(() => wire.resolve(payment()));
  expect(app.pathname()).toBe('/more/teachers');
  await students();
  await waitFor(() => expect(app.pathname()).toBe('/students/s1'));
  expect(backend.sent('POST /payments')).toHaveLength(1);
});

test('booked while a chat is open over the form: the chat stays, and back leads to the student', async () => {
  const { app, wire } = await leaveDuringSave('/inbox/thread/966500000001');
  await go(() => wire.resolve(payment()));
  expect(app.pathname()).toBe('/inbox/thread/966500000001');
  await go(() => router.back());
  await waitFor(() => expect(app.pathname()).toBe('/students/s1'));
});

test('booked while she is in another tab: the same student opened from there gets an empty form', async () => {
  const { app, backend, wire } = await leaveDuringSave('/more/teachers');
  await go(() => wire.resolve(payment()));
  await waitFor(() => expect(formsInTabs()).toHaveLength(0));
  await go(() => pushInTab('/students/payment/s1'));
  expect(app.pathname()).toBe('/students/payment/s1');
  expect(await screen.findByLabelText(p.amount)).toHaveProp('value', '');
  expect(await screen.findByRole('button', { name: p.mobile.record })).toBeEnabled();
  await go(() => router.back());
  expect(app.pathname()).toBe('/students/s1');
  expect(backend.sent('POST /payments')).toHaveLength(1);
});

test('opened from another tab during the save: the same form waits for the answer, then closes', async () => {
  const { app, backend, wire } = await leaveDuringSave('/more/teachers');
  await go(() => pushInTab('/students/payment/s1'));
  expect(app.pathname()).toBe('/students/payment/s1');
  expect(formsInTabs()).toHaveLength(1);
  expect(await screen.findByRole('button', { name: t.common.saving })).toBeDisabled();
  await go(() => wire.resolve(payment()));
  await waitFor(() => expect(formsInTabs()).toHaveLength(0));
  expect(app.pathname()).toBe('/students/s1');
  expect(backend.sent('POST /payments')).toHaveLength(1);
});

test('booked behind another tab with nothing under the form: no other page closes, then the list', async () => {
  const { app, wire } = await leaveDuringSave('/more/teachers', []);
  await go(() => wire.resolve(payment()));
  expect(app.pathname()).toBe('/more/teachers');
  await students();
  await waitFor(() => expect(app.pathname()).toBe('/students'));
});

test('refused while another tab is open: the form waits with its entry and the reason', async () => {
  const { app, wire } = await leaveDuringSave('/more/teachers');
  await go(() => wire.reject(new TypeError('Network request failed')));
  expect(app.pathname()).toBe('/more/teachers');
  await students();
  expect(app.pathname()).toBe('/students/payment/s1');
  expect(await screen.findByText(p.mobile.offline)).toBeTruthy();
  expect(screen.getByLabelText(p.amount)).toHaveProp('value', '145');
});
