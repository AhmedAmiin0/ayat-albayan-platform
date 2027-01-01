import type { TeacherMe } from '@ab/schedule';

/** Her lesson sheet reads in her zone with her fixed link once /teachers/me is read. */
export const sheetFor = (me: TeacherMe | undefined, tz: string) => ({
  tz: me?.tz ?? tz,
  fallbackLink: me?.meeting_link ?? null,
});
