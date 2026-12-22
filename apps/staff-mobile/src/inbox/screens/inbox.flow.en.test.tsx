import { renderApp, resetApp } from '@/test/app-router';
import { LOCALE_STORAGE_KEY } from '@ab/core';
import en from '@ab/shared/i18n/en.json';
import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { inboxBackend } from '@/inbox/shared/flow-backend';
import { PHONE } from '@/inbox/shared/thread-fixtures';

// An English run: the native flag is LTR (jest.setup reports RTL, the Arabic default) and English
// is the saved language, so the boot gate does not reload.
jest.mock('react-native/Libraries/ReactNative/I18nManager', () => {
  const actual = jest.requireActual('react-native/Libraries/ReactNative/I18nManager').default;
  const getConstants = () => ({ ...actual.getConstants(), isRTL: false });
  return { __esModule: true, default: { ...actual, isRTL: false, getConstants } };
});

beforeEach(resetApp);

test('English: rows without tags, thread, reply and the closed-session template sheet in en.json words', async () => {
  const { backend } = inboxBackend();
  const app = await renderApp({ url: '/inbox', backend, storage: { [LOCALE_STORAGE_KEY]: 'en' } });
  const row = within(await screen.findByRole('button', { name: /هدى سالم/ }));
  expect(row.queryByText(en.enums.leadStatus.new)).toBeNull();
  expect(row.queryByText(en.enums.leadSource.facebook_ad)).toBeNull();
  expect(screen.queryByText(en.inbox.kind.guardian)).toBeNull();

  await fireEvent.press(screen.getByRole('button', { name: /هدى سالم/ }));
  await fireEvent.changeText(await screen.findByLabelText(en.crm.inbox.composer.placeholder), 'Hello Huda');
  await fireEvent.press(screen.getByRole('button', { name: en.inbox.composer.send }));
  await waitFor(() => expect(backend.sent('POST /threads/:phone/text')).toHaveLength(1));
  expect(backend.sent('POST /threads/:phone/text')[0]?.body).toMatchObject({ text: 'Hello Huda' });
  expect(app.pathname()).toBe(`/inbox/thread/${PHONE}`);

  await fireEvent.press(screen.getByRole('button', { name: en.common.back }));
  await fireEvent.press(await screen.findByRole('button', { name: /أم يوسف/ }));
  // No chat-line template in this backend: the bar says why, «Send template» stays under it.
  expect(await screen.findByLabelText(en.inbox.reopenBar.closed)).toBeTruthy();
  expect(screen.getByRole('button', { name: en.inbox.composer.sendTemplate })).toBeTruthy();
});
