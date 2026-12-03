import { apiErrorCode } from '@ab/client-core';
import { Button, FormAlert, t } from '@ab/web-kit';
import { lessonErrorText } from '@/features/teaching/schedule';

/** A start already past sends back to the slot step; any other refusal is named. */
export function SendRefusal({ error, onPickAgain }: { error: Error; onPickAgain: () => void }) {
  const past = apiErrorCode(error) === 'date_in_past';
  return (
    <FormAlert>
      {past ? t.booking.firstLessonPast : lessonErrorText(error)}
      {past && (
        <Button type="button" variant="secondary" size="sm" className="ms-3" onClick={onPickAgain}>
          {t.booking.changeSlot}
        </Button>
      )}
    </FormAlert>
  );
}
