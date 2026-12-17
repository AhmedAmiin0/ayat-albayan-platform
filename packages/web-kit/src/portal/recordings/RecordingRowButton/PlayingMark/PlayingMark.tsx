import { t } from '@ab/web-kit/lib/i18n/i18n';

/** The one loop, a breathing dot, on the row that plays. */
export function PlayingMark() {
  return (
    <span className="inline-flex animate-fade-in items-center gap-1.5 text-xs font-semibold text-lapis">
      <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-lapis" />
      {t.familyFiles.playing}
    </span>
  );
}
