import { FilePickButton, FormAlert, t } from '@ab/web-kit';
import type { UploadStepProps } from './UploadStep.types';
import { uploadErrorText } from './upload-step.helpers';

/** The file is parsed and checked on the server only; its refusal code is shown here. */
export function UploadStep({ busy, error, onFile }: UploadStepProps) {
  const ACCEPT = '.csv,text/csv';
  const problem = uploadErrorText(error);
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
      {problem && <FormAlert>{problem}</FormAlert>}
    </section>
  );
}
