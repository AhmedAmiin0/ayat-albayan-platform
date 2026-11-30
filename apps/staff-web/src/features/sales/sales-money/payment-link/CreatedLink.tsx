import type { PaymentLinkView } from '@ab/shared';
import { useState } from 'react';
import { Button, Dialog, Toast, t } from '@ab/web-kit';
import { Amount } from '@/features/finance/subscriptions';
import { formatDate } from '@/features/sales/leads';
import { equivalentOf, fillText, linkMessage } from '@/features/sales/payment-links';
import { SendInChat } from './SendInChat';
import { SessionClosedNote } from './SessionClosedNote';

const P = t.paymentLinks;

interface Props {
  link: PaymentLinkView;
  /** The chat whose box gets the message; absent outside a chat (copy only). */
  phone?: string | undefined;
  /** A text may go in this chat now (useMaySend): the same rule as the box itself. */
  canSend: boolean;
  onClose: () => void;
  /** The server charged this link in SAR because cards do not take the package's currency. */
  converted?: boolean | undefined;
  /** Opens the course dialog over this one; the picks are kept until paid. */
  onBookCourse?: (() => void) | undefined;
}

/** She sends the message herself; the course picks wait as a draft and are booked once paid. */
export function CreatedLink({ link, phone, canSend, onClose, converted, onBookCourse }: Props) {
  const [copied, setCopied] = useState<'ok' | 'failed' | null>(null);
  const text = linkMessage(link);
  const equivalent = equivalentOf(link);
  const chat = phone === undefined ? null : { phone, canSend };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link.url);
      setCopied('ok');
    } catch {
      setCopied('failed');
    }
  };
  const actions = (
    <>
      {onBookCourse && (
        <Button variant="secondary" onClick={onBookCourse}>
          {t.courseDraft.pick}
        </Button>
      )}
      <Button variant="secondary" onClick={() => void copy()}>
        {P.copy}
      </Button>
      <SendInChat chat={chat} text={text} onSent={onClose} />
    </>
  );
  return (
    <Dialog title={P.title} onClose={onClose} actions={actions}>
      <div className="grid gap-4">
        <p role="status" className="text-sm font-semibold text-ok">
          {fillText(P.created, { when: formatDate(link.expires_at) })}
        </p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
          <dt className="text-ink-3">{P.web.agreed}</dt>
          <dd data-testid="link-amount" className="font-semibold">
            <Amount amount={link.amount} currency={link.currency} />
            {equivalent && (
              <span className="block text-xs font-normal text-ink-2">
                {fillText(P.equalAmounts, equivalent)}
              </span>
            )}
          </dd>
          <dt className="text-ink-3">{P.web.reference}</dt>
          <dd data-testid="link-reference" className="text-ink-2">
            <Amount amount={link.reference_price} currency={link.currency} />
          </dd>
        </dl>
        <p
          dir="ltr"
          className="break-all rounded-md border border-rule bg-sunk p-3 text-start text-sm"
        >
          {link.url}
        </p>
        {converted && <p className="text-xs text-ink-3">{P.convertedNote}</p>}
        <SessionClosedNote chat={chat} />
      </div>
      {copied && (
        <Toast
          tone={copied === 'failed' ? 'error' : 'info'}
          message={copied === 'failed' ? P.web.copyFailed : P.copied}
          onDismiss={() => setCopied(null)}
        />
      )}
    </Dialog>
  );
}
