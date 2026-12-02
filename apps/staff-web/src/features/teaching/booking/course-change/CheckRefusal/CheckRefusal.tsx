import { Button, FormAlert, t } from '@ab/web-kit';

/** The check's refusal, with the way back to the slot picker. */
export function CheckRefusal({
  message,
  onChangeSlot,
}: {
  message: string;
  onChangeSlot: () => void;
}) {
  return (
    <FormAlert>
      {message}
      <Button type="button" variant="secondary" size="sm" className="ms-3" onClick={onChangeSlot}>
        {t.booking.changeSlot}
      </Button>
    </FormAlert>
  );
}
