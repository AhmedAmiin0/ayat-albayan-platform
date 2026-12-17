import { ApiError } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import {
  chatBody,
  chatChanged,
  chatDraft,
  lockedFor,
  modeItems,
  numberGone,
  numberItems,
  teacherChatErrorText,
} from '@/ops/settings/TeacherChatPanel/teacher-chat-form';
import { aTeacherChatView, GONE, MAIN } from './teacher-chat.testing';

const W = t.teacherChatAdmin;

test('the draft starts from the saved view; «the usual number» is the empty choice', () => {
  expect(chatDraft(aTeacherChatView())).toEqual({ mode: 'app', number: '' });
  const whatsapp = aTeacherChatView({ mode: 'whatsapp', number_id: MAIN });
  expect(chatDraft(whatsapp)).toEqual({ mode: 'whatsapp', number: MAIN });
});

test('the body sends null for the usual number', () => {
  expect(chatBody({ mode: 'whatsapp', number: '' })).toEqual({ mode: 'whatsapp', number_id: null });
  expect(chatBody({ mode: 'app', number: MAIN })).toEqual({ mode: 'app', number_id: MAIN });
});

test('changed compares the mode, and the number only for WhatsApp (the app sends from none)', () => {
  const view = aTeacherChatView();
  expect(chatChanged({ mode: 'app', number: '' }, view)).toBe(false);
  expect(chatChanged({ mode: 'whatsapp', number: '' }, view)).toBe(true);
  expect(chatChanged({ mode: 'app', number: MAIN }, view)).toBe(false);
  const whatsapp = aTeacherChatView({ mode: 'whatsapp', number_id: MAIN });
  expect(chatChanged({ mode: 'whatsapp', number: '' }, whatsapp)).toBe(true);
  expect(chatChanged({ mode: 'whatsapp', number: MAIN }, whatsapp)).toBe(false);
});

test('a saved number that is off or deleted is gone; none or an enabled one is not', () => {
  expect(numberGone(aTeacherChatView({ number_id: GONE }))).toBe(true);
  expect(numberGone(aTeacherChatView({ number_id: MAIN }))).toBe(false);
  expect(numberGone(aTeacherChatView())).toBe(false);
});

test('a gone number starts the draft on the usual number, so Save never resends it', () => {
  const view = aTeacherChatView({ mode: 'whatsapp', number_id: GONE });
  expect(chatDraft(view)).toEqual({ mode: 'whatsapp', number: '' });
  expect(chatChanged(chatDraft(view), view)).toBe(true);
  expect(chatBody(chatDraft(view))).toEqual({ mode: 'whatsapp', number_id: null });
});

test('WhatsApp is offered only once the ref secret is set', () => {
  expect(modeItems(true)).toEqual([
    { value: 'app', label: W.modes.app, disabled: false },
    { value: 'whatsapp', label: W.modes.whatsapp, disabled: false },
  ]);
  expect(modeItems(false)[1]?.disabled).toBe(true);
  expect(modeItems(false)[0]?.disabled).toBe(false);
});

test('the numbers are the usual one, then each enabled number with its role', () => {
  const items = numberItems(aTeacherChatView().numbers);
  expect(items[0]).toEqual({ value: '', label: W.usualNumber });
  expect(items[1]).toEqual({ value: MAIN, label: `Main line · ${t.numbers.purpose.chat}` });
  expect(items).toHaveLength(3);
});

test('each refusal is said in words; anything else is the generic failure', () => {
  const refusal = (code: string) => new ApiError(409, { code });
  expect(teacherChatErrorText(refusal('number_disabled'))).toBe(W.errors.number_disabled);
  expect(teacherChatErrorText(refusal('number_not_found'))).toBe(W.errors.number_not_found);
  const secret = refusal('thread_ref_secret_missing');
  expect(teacherChatErrorText(secret)).toBe(W.errors.thread_ref_secret_missing);
  expect(teacherChatErrorText(refusal('nope'))).toBe(W.errors.generic);
  expect(teacherChatErrorText(new Error('offline'))).toBe(W.errors.generic);
});

test('without settings.write every choice is locked', () => {
  expect(lockedFor(modeItems(true), false).every((i) => i.disabled)).toBe(true);
  expect(lockedFor(modeItems(false), true).map((i) => i.disabled)).toEqual([false, true]);
});
