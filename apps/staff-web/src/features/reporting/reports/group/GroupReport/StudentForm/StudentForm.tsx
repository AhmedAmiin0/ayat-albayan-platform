import { t } from '@ab/web-kit';
import type { StudentFormProps } from './StudentForm.types';

/** One student's form under its heading; hidden it keeps its state. */
export function StudentForm({ name, shown, heading, children }: StudentFormProps) {
  return (
    <section hidden={!shown} className="grid gap-3">
      <h2 ref={shown ? heading : null} tabIndex={-1} className="font-display text-h3 font-bold">
        {t.reports.entryFor.replace('{name}', name)}
      </h2>
      {children}
    </section>
  );
}
