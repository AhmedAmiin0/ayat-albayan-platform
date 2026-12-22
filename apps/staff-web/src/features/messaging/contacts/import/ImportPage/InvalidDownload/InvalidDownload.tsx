import { Button, FormAlert, t } from '@ab/web-kit';
import type { InvalidDownloadProps } from './InvalidDownload.types';
import { useInvalidDownload } from './use-invalid-download';

/** Offered at the review step and in the run's report, so the rows can be fixed and sent again. */
export function InvalidDownload(props: InvalidDownloadProps) {
  const v = useInvalidDownload(props);
  if (!v.shown) return null;
  return (
    <div className="grid justify-items-start gap-2">
      <Button variant="secondary" disabled={v.busy} onClick={v.download}>
        {v.label}
      </Button>
      {v.failed && <FormAlert>{t.crm.contacts.web.import.downloadFailed}</FormAlert>}
    </div>
  );
}
