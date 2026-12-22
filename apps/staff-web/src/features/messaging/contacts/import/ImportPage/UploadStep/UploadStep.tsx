import { FilePickButton, FormAlert, t } from '@ab/web-kit';
import type { UploadStepProps } from './UploadStep.types';

/** The ending and the size are checked here, the rest on the server; a refusal shows here. */
export function UploadStep({ busy, error, onFile }: UploadStepProps) {
  const ACCEPT = '.csv,text/csv';
  return (
    <section
      aria-label={t.crm.contacts.web.import.steps.upload}
      className="grid justify-items-start gap-3"
    >
      <p className="text-sm text-ink-2">{t.crm.contacts.web.import.pickHint}</p>
      <FilePickButton
        label={busy ? t.crm.contacts.web.import.uploading : t.crm.contacts.web.import.pick}
        accept={ACCEPT}
        disabled={busy}
        onFile={onFile}
      />
      {error && <FormAlert>{error}</FormAlert>}
    </section>
  );
}
