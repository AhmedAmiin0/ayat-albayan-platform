import { Button, RequiredMark, t } from '@ab/web-kit';
import { ChatMediaPicker } from '@/features/teaching/booking/invoice/ChatMediaPicker';
import { InvoiceChosen } from '@/features/teaching/booking/invoice/InvoiceChosen';
import type { InvoiceFieldProps } from './InvoiceField.types';
import { UploadButton } from './UploadButton';
import { useInvoiceField } from './use-invoice-field';

/** Payment proof (R-PAY-03, R-MSG-06): a new pick replaces the old only once landed. */
export function InvoiceField(props: InvoiceFieldProps) {
  const { value } = props;
  const s = useInvoiceField(props);
  return (
    <div className="grid content-start gap-1.5">
      <span className="text-sm font-semibold text-ink">
        {t.booking.invoice.label}
        <RequiredMark />
      </span>
      <p className="text-xs text-ink-3">{t.booking.invoice.hint}</p>
      <div className="flex flex-wrap items-center gap-3">
        <UploadButton
          replacing={value !== null}
          pending={s.pending}
          invalid={s.error !== null}
          onFile={s.onFile}
        />
        {props.chatPhone && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={s.pending}
            onClick={s.openChat}
          >
            {t.booking.invoice.fromChat}
          </Button>
        )}
        {s.pending && (
          <span role="status" className="flex items-center gap-2 text-sm text-ink-3">
            <span
              aria-hidden
              className="size-4 rounded-full border-2 border-rule border-t-ink-2 motion-safe:animate-spin"
            />
            {t.booking.invoice.uploading}
          </span>
        )}
      </div>
      {value && <InvoiceChosen value={value} uploading={s.pending} onRemove={s.onRemove} />}
      {s.error && (
        <p role="alert" className="text-xs text-danger">
          {s.error}
        </p>
      )}
      {s.chatPhone && (
        <ChatMediaPicker phone={s.chatPhone} onClose={s.closeChat} onPick={s.onChatPick} />
      )}
    </div>
  );
}
