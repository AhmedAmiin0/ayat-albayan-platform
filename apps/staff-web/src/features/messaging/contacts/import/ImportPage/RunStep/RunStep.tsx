import { Button, FormAlert, t } from '@ab/web-kit';
import { Link } from '@tanstack/react-router';
import { ImportCounts } from '@/features/messaging/contacts/import/ImportPage/ImportCounts';
import { InvalidDownload } from '@/features/messaging/contacts/import/ImportPage/InvalidDownload';
import type { RunStepProps } from './RunStep.types';
import { reportExisting, resumable, runError, runLine } from './run-step.helpers';

/** Progress is the import read, refreshed by contact.import_finished (events, not polling). */
export function RunStep({ imp, onResume, busy, error }: RunStepProps) {
  const line = runLine(imp);
  const shownError = runError(imp, error);
  return (
    <section aria-label={t.crm.contacts.web.import.steps.run} className="grid gap-4">
      {resumable(imp) ? (
        <FormAlert>{line}</FormAlert>
      ) : (
        <p role="status" className="text-sm">
          {line}
        </p>
      )}
      {imp.totals && (
        <ImportCounts
          title={t.crm.contacts.web.import.report}
          summary={imp.totals}
          existingLabel={reportExisting(imp)}
        />
      )}
      {imp.totals && <InvalidDownload importId={imp.id} count={imp.totals.invalid} />}
      {shownError && <FormAlert>{shownError}</FormAlert>}
      <div className="flex flex-wrap gap-2">
        {resumable(imp) && (
          <Button disabled={busy} onClick={onResume}>
            {t.crm.contacts.web.import.resume}
          </Button>
        )}
        <Button asChild variant="secondary">
          <Link to="/admin/contacts">{t.crm.contacts.web.import.toList}</Link>
        </Button>
      </div>
    </section>
  );
}
