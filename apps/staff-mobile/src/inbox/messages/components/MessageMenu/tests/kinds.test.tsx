import { t } from '@ab/mobile-kit';
import { screen } from '@testing-library/react-native';
import { message } from '@/inbox/shared/thread-fixtures';
import { openMenu, rows } from './menu.testing';

const I = { ...t.inbox, select: t.crm.inbox.select };
const EVERYDAY = [I.reply.action, I.copy.label, I.select.part, I.forward.action, I.select.many];
const BODY = 'موعد الحلقة غدًا';
const incoming = message({
  id: 'in1',
  direction: 'inbound',
  status: 'delivered',
  body: BODY,
  replyable: true,
  forwardable: true,
});
const own = message({
  id: 'out1',
  direction: 'outbound',
  status: 'delivered',
  body: BODY,
  replyable: true,
  forwardable: true,
});
const pdf = message({
  id: 'f1',
  direction: 'inbound',
  status: 'delivered',
  body: null,
  media_mime: 'application/pdf',
  media_name: 'خطة.pdf',
  replyable: true,
  forwardable: true,
});
const deleted = message({
  id: 'd1',
  direction: 'inbound',
  status: 'delivered',
  body: BODY,
  deleted: true,
  replyable: false,
  forwardable: false,
});
const hidden = message({
  id: 'h1',
  direction: 'inbound',
  status: 'delivered',
  body: null,
  hidden: { by_name: 'سارة', at: '2026-10-30T10:00:00.000Z' },
});

test('incoming text: reply, copy, forward, then «delete from the platform» last', async () => {
  await openMenu(incoming);
  expect(rows()).toEqual([...EVERYDAY, I.hide.action]);
});

test('own text: the same rows; the no-edit note sits above delete, which stays last', async () => {
  await openMenu(own);
  expect(rows()).toEqual([...EVERYDAY, I.hide.action]);
  expect(screen.getByText(I.hide.noEdit)).toBeTruthy();
});

test('a file: reply, forward, download by its name, delete last; no copy', async () => {
  await openMenu(pdf);
  const download = I.download.label.replace('{name}', 'خطة.pdf');
  const rest = [I.select.many, download, I.hide.action];
  expect(rows()).toEqual([I.reply.action, I.forward.action, ...rest]);
});

test('a message deleted on WhatsApp: copy only, no delete', async () => {
  await openMenu(deleted);
  expect(rows()).toEqual([I.copy.label, I.select.part, I.select.many]);
});

test('a hidden message, for the admin: only «show again»', async () => {
  await openMenu(hidden);
  expect(rows()).toEqual([I.hide.unhide]);
});

test('a user who may not delete: the everyday rows only', async () => {
  await openMenu(incoming, { noSend: true });
  expect(rows()).toEqual(EVERYDAY);
});

test('no Cancel row: the backdrop closes the menu', async () => {
  await openMenu(incoming);
  expect(rows()).not.toContain(t.common.cancel);
  expect(screen.getByRole('button', { name: t.common.close })).toBeTruthy();
});
