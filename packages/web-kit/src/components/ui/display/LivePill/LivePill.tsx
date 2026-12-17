import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { LivePillProps } from './LivePill.types';

/** A row's «live lesson» mark (docs/72 Part 7 item 4): the word carries it, the dot confirms. */
export function LivePill({ label }: LivePillProps) {
  return (
    <span
      data-live-pill
      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-lapis-wash px-2 text-2xs font-semibold text-lapis"
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-lapis" />
      {label ?? t.lessonLive.pill}
    </span>
  );
}
