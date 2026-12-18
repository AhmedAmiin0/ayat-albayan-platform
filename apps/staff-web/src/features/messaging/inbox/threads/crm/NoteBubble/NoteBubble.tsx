import { Icon } from '@ab/web-kit';
import type { NoteBubbleProps } from './NoteBubble.types';
import { useNoteBubble } from './use-note-bubble';

/**
 * An internal note at its time in the log, in its own colour. It carries no bubble tools and no
 * select mark: a note is never replied to, copied, forwarded or sent.
 */
export function NoteBubble(props: NoteBubbleProps) {
  const v = useNoteBubble(props);
  return (
    <li data-note-id={props.note.id} className="flex justify-center">
      <article className="grid w-full max-w-xl gap-1 rounded-lg border border-dashed border-act bg-act-soft px-3.5 py-2.5 text-sm text-ink">
        <p className="flex items-center gap-1.5 text-2xs font-semibold text-act">
          <Icon name="eye-off" className="size-3.5" />
          {v.head}
        </p>
        <p dir="auto" className="whitespace-pre-wrap">
          {props.note.body}
        </p>
        <time dateTime={props.note.created_at} title={v.title} className="text-2xs text-ink-3">
          {v.time}
        </time>
      </article>
    </li>
  );
}
