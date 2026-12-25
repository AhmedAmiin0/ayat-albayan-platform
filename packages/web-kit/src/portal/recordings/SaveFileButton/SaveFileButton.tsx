import { Icon } from '@ab/web-kit/components/ui/display/icon';
import { Button } from '@ab/web-kit/components/ui/form/Button';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { SaveFileButtonProps } from './SaveFileButton.types';
import { useSaveFileButton } from './use-save-file-button';

/** The saving link is minted on the tap; a failure says so. */
export function SaveFileButton(props: SaveFileButtonProps) {
  const { failed, pending, download } = useSaveFileButton(props);
  return (
    <>
      {failed && (
        <span role="alert" className="text-xs text-danger">
          {t.lessonFiles.fileFailed}
        </span>
      )}
      <Button
        type="button"
        variant="secondary"
        size={props.size}
        disabled={pending}
        aria-label={props.about && `${t.familyFiles.download} · ${props.about}`}
        onClick={download}
      >
        <Icon name="download" />
        {t.familyFiles.download}
      </Button>
    </>
  );
}
