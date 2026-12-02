import { tzCity, t } from '@ab/web-kit';

/** The student's own clock and city, when it differs from the viewer's. */
export function StudentClock({ local, tz }: { local: string | null; tz: string }) {
  if (!local) return null;
  return (
    <span className="text-2xs text-ink-3">
      {t.schedule.studentTime.replace(
        '{time}',
        t.schedule.inCity.replace('{time}', local).replace('{city}', tzCity(tz) ?? tz),
      )}
    </span>
  );
}
