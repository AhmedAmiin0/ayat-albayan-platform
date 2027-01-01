import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { touched } from '@/test/money/touch-again';
import { bookedOnce } from './booked-once';
import { openFilled } from './open-form';
import type { MoneyForm } from './one-booking.types';

/** The first press comes to nothing as `fate` says; the entry stays and is sent once more. */
const sentAgain = (fate: 'refused' | 'lost') => async (form: MoneyForm) => {
  const at = await openFilled(form, fate);
  await at.press();
  await at.settled();
  form.filled();
  await at.press();
  await bookedOnce(form, 2);
};

async function readFails(form: MoneyForm) {
  const at = await openFilled(form);
  form.server.reads('failing');
  await at.awayAndBack();
  form.filled();
  form.server.reads('now');
  await at.awayAndBack();
  form.filled();
  await at.press();
  await bookedOnce(form, 1);
}

async function closedDuringSave(form: MoneyForm) {
  const at = await openFilled(form, 'held');
  form.server.reads('old');
  await at.press();
  await at.reopen();
  await form.fill();
  expect(await screen.findByRole('button', { name: form.words.saving })).toBeDisabled();
  expect(screen.queryByRole('button', { name: form.words.save })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: form.words.saving }));
  await form.server.answer();
  await bookedOnce(form, 1);
}

async function closedAfterLostAnswer(form: MoneyForm) {
  const at = await openFilled(form, 'lost');
  form.server.reads('old');
  await at.press();
  await at.settled();
  const again = await at.reopen();
  await again.fill();
  await again.press();
  await bookedOnce({ ...form, told: form.found ?? form.told }, 2);
}

async function twoQuickPresses(form: MoneyForm) {
  const at = await openFilled(form, 'held');
  await at.pressTwice();
  await form.server.answer();
  await bookedOnce(form, 1);
}

async function touchedAfterTheAnswer(form: MoneyForm) {
  await openFilled(form, 'held');
  const button = await touched(form.words.save);
  await form.server.answer();
  await button.again();
  await waitFor(form.told);
  await button.again();
  await bookedOnce(form, 1);
}

async function awayDuringSave(form: MoneyForm) {
  const at = await openFilled(form, 'held');
  await at.press();
  await at.awayAndBack();
  expect(await screen.findByRole('button', { name: form.words.saving })).toBeDisabled();
  await form.server.answer();
  await bookedOnce(form, 1);
}

async function awayAfterLostAnswer(form: MoneyForm) {
  const at = await openFilled(form, 'lost');
  await at.press();
  await at.settled();
  await at.awayAndBack();
  form.filled();
  await at.press();
  await bookedOnce(form, 2);
}

/** The ways one payment could be booked twice, run on a form as the app shows it. */
export const ONE_BOOKING: Readonly<Record<string, (form: MoneyForm) => Promise<void>>> = {
  '1 the read fails while the form is open: the entry stays': readFails,
  '2 the save is refused: the entry stays, the next press repeats the id': sentAgain('refused'),
  '3 the answer is lost: the next press repeats the id': sentAgain('lost'),
  '4 closed during the save and opened again: it waits, and is told the answer': closedDuringSave,
  '4 closed after a lost answer and opened again on the old state': closedAfterLostAnswer,
  '5 two quick presses: one request': twoQuickPresses,
  '5 touched again just after the answer: one request': touchedAfterTheAnswer,
  '6 back from the background during the save': awayDuringSave,
  '6 back from the background after a lost answer': awayAfterLostAnswer,
};
