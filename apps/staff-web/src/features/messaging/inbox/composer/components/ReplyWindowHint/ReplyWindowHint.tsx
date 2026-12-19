import { NuqtaGlyph } from '@ab/web-kit';
import type { ReplyWindowHintProps } from './ReplyWindowHint.types';
import { useReplyWindowHint } from './use-reply-window-hint';

/** Under the reply box (board Main): how long a plain reply can still go. */
export function ReplyWindowHint(props: ReplyWindowHintProps) {
  const hint = useReplyWindowHint(props);
  if (hint === null) return null;
  return (
    <p className="flex items-center gap-1.5 px-1 text-xs text-ink-2">
      <NuqtaGlyph shape="fill" className="text-ok" />
      {hint}
    </p>
  );
}
