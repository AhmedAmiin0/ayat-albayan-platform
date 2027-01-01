import { t } from '@ab/mobile-kit';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { namesTheFirst } from './made-first';
import type { Fate, PackageForm } from './one-booking.types';
import { openFilled } from './open-form';

const ownPrice = new RegExp(t.subscriptions.customPrice.label.split(' (')[0] ?? 'none');
const typePrice = async (price: string) =>
  fireEvent.changeText(await screen.findByLabelText(ownPrice), price);
const ownPill = async () =>
  fireEvent.press(screen.getByRole('checkbox', { name: t.paymentLinks.customAmount }));
const tenOff = async () =>
  fireEvent.press(screen.getByRole('radio', { name: t.pricing.discounts['10'] }));
const ownPriceOf200 = async () => {
  await ownPill();
  await typePrice('200');
};

interface Picks {
  first?: () => Promise<void>;
  /** After the failed try. */
  then: () => Promise<void>;
}

/** The first try comes to nothing as `fate` says; then the price is changed, and pressed again. */
async function pricedAnew(form: PackageForm, fate: Fate, { first, then }: Picks) {
  const at = await openFilled(form, fate);
  await first?.();
  await at.press();
  await at.settled();
  await then();
  await at.settled();
  await at.press();
}

/** The first package is named, at its own price. */
const named = (picks: Picks, price: number) => async (form: PackageForm) => {
  await pricedAnew(form, 'lost', picks);
  await namesTheFirst(form);
  expect(form.made.map((sub) => sub.price)).toEqual([price]);
};

async function nothingMadeBefore(form: PackageForm) {
  await pricedAnew(form, 'refused', { then: tenOff });
  await waitFor(form.told);
  expect(form.made.map(({ price }) => price)).toEqual([162]);
}

/** A form of packages whose price alone is changed after a try that failed. */
export const PACKAGE_PRICE: Readonly<Record<string, (form: PackageForm) => Promise<void>>> = {
  'another own price after a lost answer: the first package is named, not called saved': named(
    { first: ownPriceOf200, then: () => typePrice('150') },
    200,
  ),
  'own price switched off after a lost answer: the first package is named': named(
    { first: ownPriceOf200, then: ownPill },
    200,
  ),
  'another discount after a lost answer: the first package is named': named({ then: tenOff }, 180),
  'another discount after a try that made nothing: that package is the wanted one':
    nothingMadeBefore,
};
