import { Button, FormAlert, t } from '@ab/web-kit';
import { SavedNote } from '@/features/people/students/profile/SavedNote';
import type { SaveRowProps } from './SaveRow.types';

export function SaveRow({ submitting, message }: SaveRowProps) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-t border-rule pt-4 sm:col-span-full">
      <Button type="submit" disabled={submitting}>
        {submitting ? t.common.saving : t.common.save}
      </Button>
      {message &&
        (message.ok ? (
          <SavedNote>{message.text}</SavedNote>
        ) : (
          <FormAlert>{message.text}</FormAlert>
        ))}
    </div>
  );
}
