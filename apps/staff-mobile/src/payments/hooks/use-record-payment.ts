import { bookedOtherwise, paymentCalls, pendingRequestId, uploadOnce } from '@ab/client-core';
import type { Page } from '@ab/core';
import { paymentCreateSchema, type PaymentView, type StudentBalanceView } from '@ab/money';
import { useMutation, useQueryClient, type Query, type QueryKey } from '@tanstack/react-query';
import { useState } from 'react';
import { call, pathKey } from '@ab/mobile-kit';
import { requestId } from '@/core/lib/http/request-id';
import { useAttachmentPaths } from '@/payments/receipts/attachments';
import {
  pendingPayment,
  withPaid,
  withPayment,
  type PaymentInput,
} from '@/payments/lib/optimistic';
import { balanceKey } from './queries';
import type { Receipt } from '@/core/lib/receipts/receipt';
import { uploadReceipt } from '@/core/lib/receipts/upload-receipt';
import { paymentKeys, studentKeys } from '@/core/lib/keys';

const payments = paymentCalls(call);

/** Cached GET /payments lists of this student (their params carry its studentId). */
function studentLists(studentId: string) {
  return {
    queryKey: paymentKeys.lists,
    predicate: (q: Query) => {
      const params = q.queryKey[2];
      return typeof params === 'object' && params !== null && 'studentId' in params
        ? params.studentId === studentId
        : false;
    },
  };
}

type SentPayment = PaymentInput & { clientRequestId: string };

interface SentFiles {
  path: string | undefined;
  attachments: string[];
}

/** POST /payments: a receipt path and attachments only when there are some. */
function paymentBody(input: SentPayment, { path, attachments }: SentFiles) {
  return {
    clientRequestId: input.clientRequestId,
    subscriptionId: input.subscriptionId,
    amount: input.amount,
    currency: input.currency,
    method: paymentCreateSchema.shape.method.parse(input.method),
    paidAt: input.paidAt,
    ...(path === undefined ? {} : { receiptPath: path }),
    ...(attachments.length ? { attachments } : {}),
  };
}

/** A payment's files go up once: its retry sends the same paths, the next payment has its own. */
function useSentFiles() {
  const [receiptOnce] = useState(() => uploadOnce<string>());
  const attachmentPaths = useAttachmentPaths(uploadReceipt);

  return async (input: SentPayment): Promise<SentFiles> => {
    const { subscriptionId, clientRequestId, receipt, attachments = [] } = input;
    const upload = async (file: Receipt) =>
      receiptOnce(`${clientRequestId} ${file.uri}`, () => uploadReceipt(subscriptionId, file));
    return {
      path: receipt ? await upload(receipt) : undefined,
      attachments: await attachmentPaths(subscriptionId, attachments, clientRequestId),
    };
  };
}

interface Shown {
  snapshot: [QueryKey, unknown][];
}

/**
 * R-MOB-03 optimistic; one upload and one clientRequestId per payment so retries never double.
 * `onBooked`: this payment is recorded, not an earlier try with another amount (`earlier`).
 */
export function useRecordPayment(studentId: string, onBooked?: () => void) {
  const client = useQueryClient();
  const [request] = useState(() => pendingRequestId(requestId));
  const sentFiles = useSentFiles();
  const rollBack = (shown?: Shown) =>
    shown?.snapshot.forEach(([key, data]) => client.setQueryData(key, data));

  const record = useMutation({
    mutationKey: ['payments', 'record', studentId],
    mutationFn: async (input: SentPayment) =>
      payments.create(paymentBody(input, await sentFiles(input))),
    onMutate: async (input) => {
      const lists = studentLists(studentId);
      const balance = { queryKey: balanceKey(studentId) };
      await Promise.all([client.cancelQueries(lists), client.cancelQueries(balance)]);
      const snapshot = [...client.getQueriesData(lists), ...client.getQueriesData(balance)];
      const row = pendingPayment(input);
      client.setQueriesData<Page<PaymentView>>(lists, (page) => withPayment(page, row));
      client.setQueryData<StudentBalanceView>(balance.queryKey, (b) => withPaid(b, input));
      return { snapshot };
    },
    onSuccess: (payment, input, shown) => {
      // A second answer for the same id may come when the next payment already has its own.
      if (request.current(input.subscriptionId) === input.clientRequestId)
        request.settle(input.subscriptionId);
      if (bookedOtherwise(input, payment)) rollBack(shown);
      else onBooked?.();
    },
    onError: (_error, _input, shown) => rollBack(shown),
    // Not awaited: the form closes as soon as the API answers; the pending row stands until then.
    onSettled: () => {
      void client.invalidateQueries({ queryKey: paymentKeys.all });
      void client.invalidateQueries({ queryKey: studentKeys.one(studentId) });
      // What the package still owes: the packages and receivables lists in the other tab.
      for (const queryKey of [[...pathKey('/subscriptions'), 'list'], pathKey('/receivables')])
        void client.invalidateQueries({ queryKey });
    },
  });
  const { data, variables } = record;
  return {
    ...record,
    earlier: data && bookedOtherwise(variables, data) ? data : undefined,
    /** The id is taken at the press: a second one before the redraw is the same payment. */
    mutate: (input: PaymentInput) =>
      record.mutate({ ...input, clientRequestId: request.current(input.subscriptionId) }),
  };
}
