import type { RunningBuild } from '@ab/client-core';
import { t } from '../../lib/i18n/i18n';

const B = t.mobile.build;
const MISSING = '—';
/** Bidi isolates: a version or an id keeps its own direction inside an Arabic line. */
const isolate = (value: string): string => `⁨${value}⁩`;
const line = (label: string, value: string) => `${label}: ${isolate(value)}`;

/** The version row's lines; `updatedAt` is the update's date, formatted for the viewer. */
export function buildLines(build: RunningBuild, updatedAt: string | null): string[] {
  const update = build.updateId ?? B.embedded;
  const dated = updatedAt === null ? [] : [line(B.updatedAt, updatedAt)];
  // The app config carries no build number today: no line is better than a permanent dash.
  const numbered = build.buildNumber === '' ? [] : [line(B.buildNumber, build.buildNumber)];
  return [
    line(B.version, build.version || MISSING),
    ...numbered,
    line(B.update, update),
    ...dated,
  ];
}
