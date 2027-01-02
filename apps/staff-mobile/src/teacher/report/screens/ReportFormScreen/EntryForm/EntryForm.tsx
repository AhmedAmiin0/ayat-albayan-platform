import { StartAgainContext } from '@/teacher/report/hooks/use-start-again';
import type { EntryFormProps } from './EntryForm.types';
import { useEntryForm } from './use-entry-form';

/** The report's own form: the new one (form_version 2), else the Google Form's (v1, unchanged). */
export function EntryForm(p: EntryFormProps) {
  const { Card, cardKey, startAgain } = useEntryForm(p.entry);
  return (
    <StartAgainContext value={startAgain}>
      <Card key={cardKey} {...p} />
    </StartAgainContext>
  );
}
