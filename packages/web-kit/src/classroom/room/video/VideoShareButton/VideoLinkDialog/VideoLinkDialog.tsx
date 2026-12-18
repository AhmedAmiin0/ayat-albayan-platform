import { Button } from '@ab/web-kit/components/ui/form/Button';
import { Field } from '@ab/web-kit/components/ui/form/Field';
import { Input } from '@ab/web-kit/components/ui/form/Input';
import { Dialog } from '@ab/web-kit/components/ui/overlay/Dialog';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { LinkPreview } from './LinkPreview';
import type { VideoLinkDialogProps } from './VideoLinkDialog.types';
import { useVideoLinkDialog } from './use-video-link-dialog';

/** The paste box: a link, a preview of what it plays, and «Play for everyone» once supported. */
export function VideoLinkDialog(props: VideoLinkDialogProps) {
  const d = useVideoLinkDialog(props);
  return (
    <Dialog
      title={t.classroom.video.dialogTitle}
      layout="sheet"
      onClose={props.onClose}
      actions={
        <>
          <Button type="button" variant="ghost" onClick={props.onClose}>
            {t.classroom.video.cancel}
          </Button>
          <Button type="submit" form={d.formId} disabled={!d.source} data-testid="video-start">
            {t.classroom.video.start}
          </Button>
        </>
      }
    >
      <form id={d.formId} onSubmit={d.submit} className="flex flex-col gap-3">
        <Field
          label={t.classroom.video.linkLabel}
          hint={t.classroom.video.linkHint}
          error={d.error}
        >
          {(control) => (
            <Input
              {...control}
              dir="ltr"
              type="url"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              value={d.text}
              data-testid="video-link"
              onBlur={d.leave}
              onChange={(e) => d.setText(e.target.value)}
            />
          )}
        </Field>
        {d.source && <LinkPreview source={d.source} />}
      </form>
    </Dialog>
  );
}
