import { Icon } from '@ab/web-kit/components/ui/display/icon';
import { Button, buttonVariants } from '@ab/web-kit/components/ui/form/Button';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { useViewerActions } from './use-viewer-actions';
import type { ViewerActionsProps } from './ViewerActions.types';

/** The saving link is minted on the tap; a failure says so. */
export function ViewerActions({ studentId, file, url }: ViewerActionsProps) {
  const { failed, pending, download } = useViewerActions({ studentId, file });
  if (!url) return null;
  return (
    <>
      {failed && (
        <span role="alert" className="text-xs text-danger">
          {t.lessonFiles.fileFailed}
        </span>
      )}
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonVariants({ variant: 'secondary' })}
      >
        <Icon name="external" />
        {t.familyFiles.openTab}
      </a>
      <Button type="button" variant="secondary" disabled={pending} onClick={download}>
        <Icon name="download" />
        {t.familyFiles.download}
      </Button>
    </>
  );
}
