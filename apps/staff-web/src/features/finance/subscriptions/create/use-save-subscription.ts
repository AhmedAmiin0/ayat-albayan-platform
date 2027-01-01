import { type AskedPackage, usePackageSave } from '@ab/client-core/money-save';
import type { SubscriptionView } from '@ab/money';
import { useQueryClient } from '@tanstack/react-query';
import {
  createSubscription,
  type CreateSubscriptionBody,
  MONEY_KEY,
  refreshMoneyWrite,
} from '@/features/finance/subscriptions/api';
import { priceChangedQuote } from './price-changed';

interface PackageToSave {
  studentId: string;
  /** What the dialog asks for by now, or null while it is not complete. */
  entered: AskedPackage | null;
  onSaved: () => void;
}

type PackageInput = Omit<CreateSubscriptionBody, 'clientRequestId'>;

/**
 * POST /subscriptions, one package until a save has its answer, whatever is changed in the form or
 * asked for by a later one: neither sees the packages, so an `earlier` one is named. A failed
 * save reads the money again, the quotes with it, so that after a `price_changed` the preview
 * shows the newest price while the admin confirms it (docs/71 Part 4).
 */
export function useSaveSubscription({ studentId, entered, onSaved }: PackageToSave) {
  const queryClient = useQueryClient();
  const { send, saving, blocked, last, earlier, error, clear } = usePackageSave<
    PackageInput,
    SubscriptionView
  >({
    target: `package ${studentId}`,
    entered,
    standing: '',
    makeId: () => crypto.randomUUID(),
    save: (body, clientRequestId) => createSubscription({ ...body, clientRequestId }),
    effects: {
      onSuccess: () => void refreshMoneyWrite(queryClient),
      onError: () => void queryClient.invalidateQueries({ queryKey: MONEY_KEY }),
    },
    onAnswer: () => onSaved(),
  });
  // A save found on its way may be of another package: its new price is not this one's.
  const sameTerms = JSON.stringify(last?.input.pricing) === JSON.stringify(entered?.pricing);
  const changed = sameTerms ? priceChangedQuote(error) : null;
  return {
    send,
    saving,
    blocked,
    earlier,
    error,
    changed,
    failure: error !== null && changed === null,
    /** Takes a refusal off the form; a save on its way keeps its answer. */
    forgive: () => {
      if (error) clear();
    },
  };
}
