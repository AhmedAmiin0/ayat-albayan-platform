import { t } from '@ab/mobile-kit';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { namesTheFirst, thenItsOwn } from './made-first';
import type { MadePackage, PackageForm } from './one-booking.types';
import { openFilled } from './open-form';

const half = { name: t.pricing.durations['30'] };
const otherLength = async () => fireEvent.press(await screen.findByRole('radio', half));
const changed = ({ made }: PackageForm, to: Partial<MadePackage>) =>
  made.forEach((pkg) => Object.assign(pkg, to));

/** The button of a save on its way sends nothing, and then the answer comes. */
async function waitsForTheFirst(form: PackageForm) {
  const saving = await screen.findByRole('button', { name: form.words.saving });
  expect(saving).toBeDisabled();
  await fireEvent.press(saving);
  await form.server.answer();
  expect(form.server.ids()).toHaveLength(1);
}

async function changedDuringSave(form: PackageForm) {
  const at = await openFilled(form, 'held');
  await at.press();
  await otherLength();
  await waitsForTheFirst(form);
  await namesTheFirst(form);
}

async function openedForAnother(form: PackageForm) {
  const at = await openFilled(form, 'held');
  form.server.reads('old');
  await at.press();
  const again = await at.reopen();
  await otherLength();
  await waitsForTheFirst(form);
  await namesTheFirst(form);
  await again.press();
  await waitFor(form.told);
  expect(form.server.bookings()).toBe(2);
}

async function openedDuringSave(form: PackageForm) {
  const at = await openFilled(form, 'held');
  form.server.reads('old');
  await at.press();
  await at.reopen();
  await waitsForTheFirst(form);
  await namesTheFirst(form);
}

async function cancelledSince(form: PackageForm) {
  const at = await openFilled(form, 'lost');
  await at.press();
  await at.settled();
  changed(form, { status: 'cancelled' });
  await at.press();
  await thenItsOwn(form);
}

async function anotherAfterLoss(form: PackageForm) {
  const at = await openFilled(form, 'lost');
  await at.press();
  await at.settled();
  await otherLength();
  await at.press();
  await namesTheFirst(form);
  expect(screen.getByRole('radio', half)).toBeChecked();
  await at.press();
  await thenItsOwn(form);
}

async function openedAfterLoss(form: PackageForm) {
  const at = await openFilled(form, 'lost');
  form.server.reads('old');
  await at.press();
  await at.settled();
  const again = await at.reopen();
  await otherLength();
  await again.press();
  await namesTheFirst(form);
}

async function paidSince(form: PackageForm) {
  const at = await openFilled(form, 'lost');
  await at.press();
  await at.settled();
  changed(form, { status: 'active', paid: 180 });
  await at.press();
  await namesTheFirst(form);
  form.filled();
  await at.press();
  await thenItsOwn(form);
}

/** What only a form of packages can do wrong, beside `ONE_BOOKING`. */
export const ONE_PACKAGE: Readonly<Record<string, (form: PackageForm) => Promise<void>>> = {
  'another length during the save: the package that was made is named': changedDuringSave,
  'closed during the save and opened again as it opens: the first package is named':
    openedDuringSave,
  'closed during the save and opened for another length: the first package is named':
    openedForAnother,
  'a lost package that is cancelled by now is not called saved: a new one is': cancelledSince,
  'another length after a lost answer: the first package is named, not called saved':
    anotherAfterLoss,
  'closed after a lost answer and opened for another length: the first package is named':
    openedAfterLoss,
  'a lost package that is paid by now is named: the next press makes a second one': paidSince,
};
