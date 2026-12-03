import { WA_CAPTION_MAX } from '@ab/shared';
import { Icon, IconButton, controlClass, t, cn } from '@ab/web-kit';
import { ComposerError } from '@/features/messaging/inbox/composer/components/ComposerError';
import { ReplyStrip } from '@/features/messaging/inbox/composer/components/ReplyStrip';
import { FileChip } from './FileChip';
import type { FileComposerProps } from './FileComposer.types';
import { useFileComposer } from './use-file-composer';

export function FileComposer(props: FileComposerProps) {
  const { file, onDone } = props;
  const s = useFileComposer(props);
  return (
    <form className="grid gap-1.5" onSubmit={s.onSubmit}>
      <ReplyStrip returnFocus={s.captionBox} />
      <div className="flex items-center gap-1.5">
        <FileChip file={file} />
        <IconButton
          label={t.inbox.composer.removeFile}
          disabled={s.pending}
          className="rounded-full"
          onClick={onDone}
        >
          <Icon name="x" className="size-5" />
        </IconButton>
      </div>
      <div className="flex items-end gap-1.5">
        <input
          ref={s.captionBox}
          aria-label={t.inbox.composer.captionPlaceholder}
          {...s.box}
          placeholder={t.inbox.composer.captionPlaceholder}
          maxLength={WA_CAPTION_MAX}
          dir="auto"
          value={s.caption}
          onChange={(e) => s.setCaption(e.target.value)}
          className={cn(controlClass, 'min-h-11 min-w-0 flex-1 rounded-[22px]')}
        />
        <IconButton
          type="submit"
          label={t.inbox.composer.sendFile}
          disabled={s.pending}
          aria-busy={s.pending || undefined}
          className="rounded-full bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground"
        >
          <Icon name="send" className="size-5" />
        </IconButton>
      </div>
      {s.error && <ComposerError id={s.errorId} text={s.error} />}
    </form>
  );
}
