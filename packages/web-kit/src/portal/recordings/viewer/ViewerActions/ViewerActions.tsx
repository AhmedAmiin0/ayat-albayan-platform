import { Icon } from '@ab/web-kit/components/ui/display/icon';
import { buttonVariants } from '@ab/web-kit/components/ui/form/Button';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { SaveFileButton } from '@ab/web-kit/portal/recordings/SaveFileButton';
import type { ViewerActionsProps } from './ViewerActions.types';

export function ViewerActions({ studentId, file, url }: ViewerActionsProps) {
  if (!url) return null;
  return (
    <>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonVariants({ variant: 'secondary' })}
      >
        <Icon name="external" />
        {t.familyFiles.openTab}
      </a>
      <SaveFileButton studentId={studentId} file={file} />
    </>
  );
}
