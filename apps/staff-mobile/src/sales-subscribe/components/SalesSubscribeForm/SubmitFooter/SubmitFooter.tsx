import { Button } from '@ab/mobile-kit';
import { OpenPackageError } from '@/subscribe';
import type { FormPartProps } from '@/sales-subscribe/components/SalesSubscribeForm/SalesSubscribeForm.types';

/** The failure (an open package to open, start after or cancel), then the submit button. */
export function SubmitFooter({ form: f }: FormPartProps) {
  const { failed } = f.payment;
  return (
    <>
      {failed ? (
        <OpenPackageError
          error={failed}
          text={f.payment.errorText(failed)}
          onOpen={f.openTransfer}
          {...f.start.startFrom}
          cancelUnpaid={f.payment.cancelUnpaid}
        />
      ) : null}
      <Button
        label={f.payment.label}
        busy={f.payment.buttonBusy}
        disabled={f.payment.disabled}
        onPress={f.submit}
      />
    </>
  );
}
