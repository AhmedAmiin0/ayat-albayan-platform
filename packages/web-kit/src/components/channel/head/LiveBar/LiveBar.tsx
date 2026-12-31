import { ChatGlyph } from '@ab/web-kit/components/channel/bubble/ChatGlyph';
import { Button } from '@ab/web-kit/components/ui/form/Button';
import type { LiveBarProps } from './LiveBar.types';

/** A room open now, pinned over a chat: what it is, a line about it and the one filled way in. */
export function LiveBar(p: LiveBarProps) {
  return (
    <section
      aria-label={p.title}
      className="flex flex-wrap items-center gap-3 rounded-lg border border-rule bg-lapis-wash px-3 py-2.5"
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-card text-lapis">
        <ChatGlyph name="video" />
      </span>
      <div className="grid min-w-0 basis-40 grow gap-0.5">
        <p className="font-bold text-ink">{p.title}</p>
        <p
          aria-live={p.ticking ? 'off' : undefined}
          className="line-clamp-2 text-xs wrap-anywhere text-ink-2 tabular-nums"
        >
          {p.meta}
        </p>
      </div>
      <Button
        size="sm"
        variant={p.quiet ? 'secondary' : 'primary'}
        disabled={p.busy}
        aria-busy={p.busy}
        aria-label={p.actionLabel}
        onClick={p.onAction}
      >
        {p.action}
      </Button>
    </section>
  );
}
