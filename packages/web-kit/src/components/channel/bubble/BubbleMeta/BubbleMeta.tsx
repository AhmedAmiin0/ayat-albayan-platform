import { isPending, ticksOf } from '@ab/client-core';
import { cn } from '@ab/web-kit/lib/utils';
import { ChatGlyph } from '@ab/web-kit/components/channel/bubble/ChatGlyph';
import type { Props } from './BubbleMeta.types';
import { c, TICKS } from './bubble-meta.helpers';

/** The tick change crossfades on the quick duration. */
export function BubbleMeta({ message: m, time }: Props) {
  const ticks = ticksOf(m);
  const tick = ticks ? TICKS[ticks] : null;
  const when = isPending(m) ? c.sending : time;
  return (
    <p className="flex items-center justify-end gap-1 text-2xs text-ink-3 tabular-nums">
      {m.edited && <span>{c.actions.edited}</span>}
      {m.edited && <span aria-hidden="true">·</span>}
      <span data-time="">{when}</span>
      {tick && (
        <span role="img" aria-label={tick.label} data-ticks={ticks} className="inline-grid">
          <ChatGlyph
            name={tick.glyph}
            className={cn('size-4 transition-colors duration-(--duration-quick)', tick.tone)}
          />
        </span>
      )}
    </p>
  );
}
