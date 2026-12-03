import { Icon, IconButton, t, cn } from '@ab/web-kit';
import { AttachButton } from '@/features/messaging/inbox/composer/components/AttachButton';
import { QuoteButton } from '@/features/messaging/inbox/composer/quote/QuoteButton';
import { SavedRepliesButton } from '@/features/messaging/inbox/saved-replies/components/SavedRepliesButton';
import type { ComposerToolsProps } from './ComposerTools.types';

/** The mode toggle, the paperclip, the locked saved replies and the quote, each when it shows. */
export function ComposerTools(props: ComposerToolsProps) {
  const { thread, mode, onMode, tools, onPick, onProblem } = props;
  const templating = mode === 'template';
  const next = templating ? 'text' : 'template';
  return (
    <>
      {tools.toggle && (
        <IconButton
          label={t.inbox.composer.modeTemplate}
          aria-pressed={templating}
          className={cn('rounded-full', templating && 'bg-lapis-wash text-lapis')}
          onClick={() => onMode(next)}
        >
          <Icon name="template" className="size-5" />
        </IconButton>
      )}
      {tools.attach && <AttachButton onPick={onPick} onProblem={onProblem} />}
      {tools.locked && <SavedRepliesButton locked />}
      {tools.quote && <QuoteButton thread={thread} onFilled={() => onMode('text')} />}
    </>
  );
}
