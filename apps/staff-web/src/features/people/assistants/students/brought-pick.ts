import { t } from '@ab/web-kit';
import type { BroughtBy } from '@/features/people/assistants/api';
import { formatDate } from '@/features/sales/leads';

const B = t.assistants.brought;

/** The picked assistant id (the saved one until another is picked) and whether it can be saved. */
export function broughtPick(saved: BroughtBy['assistant'], pick: string | null, day: string) {
  const savedId = saved?.id ?? '';
  const value = pick ?? savedId;
  return { value, changed: value !== savedId || (day !== '' && saved !== null) };
}

/** Who brought the student, and since when when that is known. */
export function broughtSummary({ assistant, brought_at }: BroughtBy) {
  return {
    name: assistant ? assistant.name : B.none,
    since: assistant && brought_at ? B.since.replace('{date}', formatDate(brought_at)) : null,
  };
}
