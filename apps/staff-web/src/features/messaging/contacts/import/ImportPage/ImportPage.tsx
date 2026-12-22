import { t } from '@ab/web-kit';
import { ContactsOff } from '@/features/messaging/contacts/ContactsOff';
import { SubPageHead } from '@/features/messaging/contacts/SubPageHead';
import { ImportSteps } from './ImportSteps';
import { MapStep } from './MapStep';
import { ReviewStep } from './ReviewStep';
import { RunStep } from './RunStep';
import { UploadStep } from './UploadStep';
import type { ImportPageProps } from './ImportPage.types';
import { useImportPage } from './use-import-page';

/** The ContactImport board's four steps; nothing is written before the review step. */
export function ImportPage(props: ImportPageProps) {
  const v = useImportPage(props);
  if (!v.shown) return <ContactsOff />;
  return (
    <>
      <SubPageHead title={t.crm.contacts.web.import.heading} />
      <ImportSteps at={v.at} />
      {v.step === 'upload' && <UploadStep busy={v.busy} error={v.uploadError} onFile={v.onFile} />}
      {v.mapping && (
        <MapStep
          imp={v.mapping}
          fields={v.fields}
          choices={v.choices}
          onChange={v.change}
          onBack={v.toUpload}
          onNext={v.toReview}
          busy={v.busy}
          error={v.error}
        />
      )}
      {v.reviewing && (
        <ReviewStep
          imp={v.reviewing}
          tags={v.tags}
          people={v.people}
          me={v.me}
          choices={v.choices}
          onChange={v.change}
          onBack={v.toMap}
          onRun={v.start}
          busy={v.busy}
          error={v.error}
        />
      )}
      {v.running && <RunStep imp={v.running} onResume={v.resume} busy={v.busy} error={v.error} />}
    </>
  );
}
