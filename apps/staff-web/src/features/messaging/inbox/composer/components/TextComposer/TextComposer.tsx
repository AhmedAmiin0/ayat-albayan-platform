import { Icon, IconButton, controlClass, t, cn } from '@ab/web-kit';
import { ComposerError } from '@/features/messaging/inbox/composer/components/ComposerError';
import { EditStrip } from '@/features/messaging/inbox/composer/components/EditStrip';
import { ReplyStrip } from '@/features/messaging/inbox/composer/components/ReplyStrip';
import type { TextComposerProps } from './TextComposer.types';
import { useTextComposer } from './use-text-composer';

export function TextComposer(props: TextComposerProps) {
  const { leading, extras } = props;
  const s = useTextComposer(props);
  return (
    <form className="grid gap-1.5" onSubmit={s.onSubmit}>
      <ReplyStrip returnFocus={s.area} />
      <EditStrip returnFocus={s.area} />
      {extras?.above}
      <div className="flex items-end gap-1.5">
        {leading}
        <textarea
          ref={s.area}
          aria-label={t.inbox.composer.messageLabel}
          {...s.box}
          rows={1}
          value={s.text}
          onChange={(e) => s.write(e.target.value)}
          {...extras?.boxProps}
          onKeyDown={s.onKeyDown}
          className={cn(
            controlClass,
            'min-h-11 min-w-0 flex-1 resize-none rounded-[22px] py-2.5 leading-normal',
          )}
        />
        <IconButton
          type="submit"
          label={t.inbox.composer.send}
          disabled={s.blocked}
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
