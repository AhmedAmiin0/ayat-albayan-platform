import { renderApp, resetApp } from '@/test/app-router'; // first: its jest.mock calls must precede the app
import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { currentServerNow } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import type { ThreadForward } from '@ab/shared';
import { GUARDIAN_PHONE, inboxBackend, LEAD_FIRST_ID } from '@/inbox/shared/flow-backend';
import { message, PHONE, thread, uid } from '@/inbox/shared/thread-fixtures';

const mockCopy = jest.fn((_text: string) => true);
jest.mock('@/core/lib/clipboard', () => ({
  copyToClipboard: (text: string) => mockCopy(text),
  copyOrShare: async () => 'copied',
}));

beforeEach(async () => {
  mockCopy.mockClear();
  await resetApp();
});

const S = t.crm.inbox.select;
const SECOND = uid('m77');
const OPEN_PHONE = '+966500000009';
const recent = (min: number) => new Date(currentServerNow().getTime() - min * 60_000).toISOString();

/** The lead's chat with two messages, a third chat whose window is open. */
async function openLeadChat() {
  const { backend, log } = inboxBackend();
  const first = log[PHONE]?.[0];
  if (first) {
    const second = message({ ...first, id: SECOND, body: 'وموعد الحلقة؟', created_at: recent(30) });
    const held = { ...first, replyable: true, forwardable: true };
    log[PHONE] = [held, { ...second, forwardable: true }];
  }
  const chat = (phone: string, name: string, minutes: number) => ({
    ...thread,
    phone_e164: phone,
    display_name: name,
    last_inbound_at: recent(minutes),
    last_message_at: recent(minutes),
  });
  const items = [
    chat(PHONE, 'هدى سالم', 30),
    chat(OPEN_PHONE, 'أبو ريان', 5),
    chat(GUARDIAN_PHONE, 'أم يوسف', 48 * 60),
  ];
  backend.on('GET /threads', () => ({ items, total: items.length, page: 1, pageSize: 25 }));
  await renderApp({ url: '/inbox', backend });
  await fireEvent.press(await screen.findByRole('button', { name: /هدى سالم/ }));
  await fireEvent(await screen.findByTestId(`bubble-${LEAD_FIRST_ID}`), 'longPress');
  const menu = within(screen.getByTestId('message-menu'));
  await fireEvent.press(menu.getByRole('button', { name: S.many }));
  return backend;
}

const bar = () => within(screen.getByTestId('select-bar'));

test('«تحديد عدة رسائل»: the bar counts the picks; a tap on a row adds it, «إلغاء التحديد» ends it', async () => {
  await openLeadChat();
  expect(bar().getByText(t.inbox.select.count.one)).toBeTruthy();
  await fireEvent.press(
    screen.getByRole('checkbox', { name: new RegExp(t.inbox.select.check), checked: false }),
  );
  expect(bar().getByText(t.inbox.select.count.two)).toBeTruthy();
  await fireEvent.press(bar().getByRole('button', { name: S.clear }));
  expect(screen.queryByTestId('select-bar')).toBeNull();
  expect(screen.queryByRole('checkbox', { name: new RegExp(t.inbox.select.check) })).toBeNull();
});

test('copy several: one text, «sender · time» over each, oldest first; «تم النسخ»', async () => {
  await openLeadChat();
  await fireEvent.press(
    screen.getByRole('checkbox', { name: new RegExp(t.inbox.select.check), checked: false }),
  );
  await fireEvent.press(bar().getByRole('button', { name: t.inbox.copy.action }));
  const text = mockCopy.mock.calls[0]?.[0] ?? '';
  const blocks = text.split('\n\n');
  expect(blocks).toHaveLength(2);
  expect(blocks[0]).toMatch(/^هدى سالم · /);
  expect(blocks[1]).toContain('وموعد الحلقة؟');
  expect(await screen.findByText(t.inbox.copy.done)).toBeTruthy();
  expect(screen.queryByTestId('select-bar')).toBeNull();
});

test('forward several to an open chat; a chat past 24 h cannot be picked and says why', async () => {
  const backend = await openLeadChat();
  await fireEvent.press(
    screen.getByRole('checkbox', { name: new RegExp(t.inbox.select.check), checked: false }),
  );
  await fireEvent.press(bar().getByRole('button', { name: t.inbox.forward.action }));
  expect(await screen.findByText(t.inbox.forward.titleMany.two)).toBeTruthy();
  const closed = await screen.findByRole('checkbox', { name: 'أم يوسف' });
  expect(closed).toBeDisabled();
  expect(screen.getAllByText(S.windowPassed).length).toBeGreaterThan(0);
  await fireEvent.press(screen.getByRole('checkbox', { name: 'أبو ريان' }));
  backend.on('POST /threads/forward', ({ body }) => ({
    results: (body as ThreadForward).targets.map((phone) => ({
      phone,
      sent: true,
      message_id: `f-${phone}`,
    })),
  }));
  await fireEvent.press(
    screen.getByRole('button', { name: new RegExp(`^${t.inbox.forward.send} ·`) }),
  );
  await waitFor(() => expect(backend.sent('POST /threads/forward')).toHaveLength(2));
  const bodies = backend.sent('POST /threads/forward').map((r) => r.body as ThreadForward);
  expect(bodies.map((b) => b.messageId)).toEqual([LEAD_FIRST_ID, SECOND]);
  expect(bodies.every((b) => b.targets.join() === OPEN_PHONE)).toBe(true);
  expect(await screen.findByText(S.forwarded)).toBeTruthy();
});
