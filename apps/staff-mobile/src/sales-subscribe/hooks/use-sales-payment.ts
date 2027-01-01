import { REMEMBERED_MS, salesPaymentCalls } from '@ab/client-core';
import type { SalesMoneySubscriptionView } from '@ab/shared';
import {
  type MutationState,
  useMutation,
  useMutationState,
  useQueryClient,
} from '@tanstack/react-query';
import { call } from '@ab/mobile-kit';
import { requestId } from '@/core/lib/http/request-id';
import { useAttachmentPaths } from '@/payments/receipts/attachments';
import { familiesReadAt, refreshFamily } from '@/sales-subscribe/lib/family';
import {
  type BookedAnswer,
  isEarlierTry,
  movedBefore,
  type SentTransfer,
} from '@/sales-subscribe/lib/transfer-entries';
import { uploadSalesReceipt } from './upload-sales-receipt';

const payments = salesPaymentCalls(call);
const SAVES = ['sales', 'payments', 'create'];

type Save = MutationState<BookedAnswer, Error, SentTransfer>;

/** Every save the app still knows, the latest last, whichever screen and chat sent it. */
export const useTransferSaves = () => useMutationState<Save>({ filters: { mutationKey: SAVES } });

const onTheWay =
  (subscriptionId: string) =>
  ({ status, variables }: Pick<Save, 'status' | 'variables'>): boolean =>
    status === 'pending' && variables?.subscriptionId === subscriptionId;

interface SalesPaymentOptions {
  sub: SalesMoneySubscriptionView;
  /** The chat's phone for a child not hers (sales.renew_any); none for hers. */
  bind: { phone?: string };
  /** The entry's id: a save and its refusal are found by it. */
  clientRequestId: string;
  /** Called for every booked transfer, also when its form has left the screen by then. */
  onBooked: (subscriptionId: string, answer: BookedAnswer) => void;
}

/** R-ASST-04: each photo uploads once; the API sets the bank method. */
export function useSalesPayment(options: SalesPaymentOptions) {
  const { sub, bind, clientRequestId, onBooked } = options;
  const client = useQueryClient();
  const attachmentPaths = useAttachmentPaths((id, receipt) =>
    uploadSalesReceipt(id, receipt, bind),
  );
  // By the package alone: a family with two numbers has two chats, and both list it.
  const mutationKey = [...SAVES, sub.id];
  const { mutate } = useMutation({
    mutationKey,
    gcTime: REMEMBERED_MS,
    mutationFn: async (input: SentTransfer): Promise<BookedAnswer> => {
      const attachments = await attachmentPaths(input.subscriptionId, input.attachments);
      const payment = await payments.create({
        subscriptionId: input.subscriptionId,
        amount: input.amount,
        currency: input.currency,
        paidAt: input.paidAt,
        ...(attachments.length ? { attachments } : {}),
        ...(input.note === null ? {} : { note: input.note }),
        clientRequestId: input.entry.clientRequestId,
        ...bind,
      });
      return {
        clientRequestId: input.entry.clientRequestId,
        nextId: requestId(),
        booking: {
          payment,
          earlier: isEarlierTry(payment, input),
          listReadAt: familiesReadAt(client),
          seen: false,
        },
      };
    },
    onSuccess: (answer, input) => onBooked(input.subscriptionId, answer),
    onSettled: (_answer, _error, { phone }) => refreshFamily(client, phone),
  });
  // Read by the entry's id: what `useMutation` knows of a save goes with the form that sent it.
  const saves = useTransferSaves();
  const tries = saves.filter((save) => save.variables?.entry.clientRequestId === clientRequestId);
  const send = (input: SentTransfer) => {
    const sent = tries.flatMap(({ variables }) => variables ?? []);
    const moved = movedBefore(sent, input);
    // Asked at the press itself: a second press before the redraw finds the first one.
    if (client.isMutating({ mutationKey }) === 0) mutate({ ...input, moved });
  };
  return {
    send,
    saving: saves.some(onTheWay(sub.id)),
    error: tries.at(-1)?.error ?? null,
    /** Sent before: its id goes out again, and the server books that once. */
    known: tries.length > 0,
  };
}
