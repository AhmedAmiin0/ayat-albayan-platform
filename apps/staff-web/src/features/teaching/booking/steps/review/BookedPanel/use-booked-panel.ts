import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useViewerTz } from '@ab/web-kit';
import { invoicesQuery } from '@/features/teaching/booking/invoice/api.invoice';
import { useBookingMode, useChatReturn } from '@/features/teaching/booking/mode';
import type { BookedPanelProps, BookedPanelState } from './BookedPanel.types';
import { canRecordPayment, firstLesson, hasInvoice, paymentTarget } from './booked-flags';

function useFlag() {
  const [on, set] = useState(false);
  return { on, open: () => set(true), close: () => set(false) };
}

function useOutcomes() {
  const subscribe = useFlag();
  const pay = useFlag();
  const [subscribed, setSubscribed] = useState(false);
  const [paid, setPaid] = useState(false);
  const onSubscribed = () => {
    subscribe.close();
    setSubscribed(true);
  };
  const onPaid = () => {
    pay.close();
    setPaid(true);
  };
  return { subscribe, pay, subscribed, paid, onSubscribed, onPaid };
}

export function useBookedPanel(props: BookedPanelProps): BookedPanelState {
  const { result, kind, subscribeFor } = props;
  const sales = useBookingMode() === 'sales';
  const o = useOutcomes();
  const { first, week } = firstLesson(result, useViewerTz());
  const invoices = useQuery({
    ...invoicesQuery({ ruleId: result.rule_id }),
    enabled: hasInvoice(kind, sales),
  });
  const invoice = invoices.data?.[0];
  const pay = { invoice, student: subscribeFor };
  return {
    sales,
    backToChat: useChatReturn(),
    subscribed: o.subscribed,
    paid: o.paid,
    offer: Boolean(subscribeFor) && !o.subscribed,
    week,
    firstAt: first?.starts_at,
    invoice,
    canRecord: canRecordPayment(kind, o, pay),
    payFor: paymentTarget(o.pay.on, invoice, subscribeFor),
    subscribeDialogFor: o.subscribe.on ? (subscribeFor ?? null) : null,
    openSubscribe: o.subscribe.open,
    closeSubscribe: o.subscribe.close,
    onSubscribed: o.onSubscribed,
    openPay: o.pay.open,
    closePay: o.pay.close,
    onPaid: o.onPaid,
  };
}
