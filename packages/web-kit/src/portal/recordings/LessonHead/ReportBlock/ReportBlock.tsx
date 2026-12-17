import { Icon } from '@ab/web-kit/components/ui/display/icon';
import { Button } from '@ab/web-kit/components/ui/form/Button';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ReportSummary } from '@ab/web-kit/portal/recordings/ReportSummary';
import type { Props } from './ReportBlock.types';

/** The report page opens without the recording button (recordings spec §1). */
export function ReportBlock({ reportId, onOpenReport }: Props) {
  return (
    <>
      <ReportSummary reportId={reportId} />
      <Button
        type="button"
        variant="secondary"
        className="justify-self-start"
        onClick={() => onOpenReport({ reportId, recordingId: null })}
      >
        <Icon name="receipt" />
        {t.lessonFiles.openReport}
      </Button>
    </>
  );
}
