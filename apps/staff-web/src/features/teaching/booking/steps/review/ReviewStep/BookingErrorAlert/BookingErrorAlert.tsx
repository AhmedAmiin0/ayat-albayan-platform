import { Button, FormAlert, t } from '@ab/web-kit';
import { lessonErrorText } from '@/features/teaching/schedule';
import type { BookingErrorAlertProps } from './BookingErrorAlert.types';

export function BookingErrorAlert(props: BookingErrorAlertProps) {
  const { past, backToInvoice } = props;
  return (
    <FormAlert>
      {past ? t.booking.firstLessonPast : lessonErrorText(props.error)}
      {past && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="ms-3"
          onClick={props.onPastSlot}
        >
          {t.booking.changeSlot}
        </Button>
      )}
      {backToInvoice && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="ms-3"
          onClick={props.onFixInvoice}
        >
          {t.booking.invoice.upload}
        </Button>
      )}
    </FormAlert>
  );
}
