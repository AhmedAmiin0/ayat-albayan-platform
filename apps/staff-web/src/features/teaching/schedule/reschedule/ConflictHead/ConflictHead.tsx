import { NuqtaGlyph, tzCity, t } from '@ab/web-kit';

/** The alert's title, then which zone the clash times are in. */
export function ConflictHead({ titleId, tz }: { titleId: string; tz: string }) {
  return (
    <>
      <div role="alert">
        <h3 id={titleId} className="flex items-center gap-2 font-semibold">
          <NuqtaGlyph shape="struck" className="text-danger" />
          <span>{t.booking.conflictTitle}</span>
        </h3>
      </div>
      <p className="text-xs text-ink-2">
        {t.schedule.zoneNote.replace('{city}', tzCity(tz) ?? tz)}
      </p>
    </>
  );
}
