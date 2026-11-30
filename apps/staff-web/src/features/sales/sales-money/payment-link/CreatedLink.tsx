import type { PaymentLinkView } from '@ab/shared';
import { useState } from 'react';
import { Button, Dialog, Toast, t } from '@ab/web-kit';
import { formatDate } from '@/features/sales/leads';
import { fillText, linkMessage } from '@/features/sales/payment-links';
import { LinkFacts } from './LinkFacts';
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
        <LinkFacts link={link} />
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
