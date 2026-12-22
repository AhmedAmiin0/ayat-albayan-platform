import { Button, t } from '@ab/web-kit';
import { Link } from '@tanstack/react-router';
import { ImportCounts } from '@/features/messaging/contacts/import/ImportPage/ImportCounts';
import type { RunStepProps } from './RunStep.types';
import { runLine } from './run-step.helpers';

/** Progress is the import read, refreshed by contact.import_finished (events, not polling). */
export function RunStep({ imp }: RunStepProps) {
  const line = runLine(imp);
  return (
    <section aria-label={t.crm.contacts.web.import.steps.run} className="grid gap-4">
      <p role="status" className="text-sm">
        {line}
      </p>
      {imp.totals && <ImportCounts title={t.crm.contacts.web.import.report} summary={imp.totals} />}
      <Button asChild variant="secondary" className="justify-self-start">
        <Link to="/admin/contacts">{t.crm.contacts.web.import.toList}</Link>
      </Button>
    </section>
  );
}
