import { t } from '@ab/mobile-kit';

const wordsOf = (online: boolean) =>
  online
    ? { idle: t.paymentLinks.create, busy: t.paymentLinks.creating }
    : { idle: t.salesMoney.saveSubscription, busy: t.salesMoney.saving };

interface Subscribing {
  online: boolean;
  /** The package is on its way: online payment may be picked by then. */
  saving: boolean;
  /** The payment link is on its way. */
  creating: boolean;
}

/** The words on the form's one button: what is on its way, else what the picked method does. */
export const subscribeWords = ({ online, saving, creating }: Subscribing): string =>
  saving || creating ? wordsOf(creating).busy : wordsOf(online).idle;
