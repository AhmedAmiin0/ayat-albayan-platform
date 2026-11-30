import type {
  GoogleClient,
  GoogleListedEvent,
} from '@/modules/platform/google-sync/google-client.port';
import { EVENT, PLATFORM_SOURCE } from '@/modules/platform/google-sync/google-format';

/** Script and our titles share the prefix; the tag tells ours apart. */
const TITLE = EVENT.titlePrefix.trim();

const isTagged = (e: GoogleListedEvent): boolean =>
  e.extendedProperties?.private?.ab_source === PLATFORM_SOURCE;

const isLive = (e: GoogleListedEvent): boolean => e.status !== 'cancelled' && !isTagged(e);

const startsAtSame = (e: GoogleListedEvent, startsAt: string): boolean =>
  Date.parse(e.start?.dateTime ?? '') === Date.parse(startsAt);

const looksScripted = (e: GoogleListedEvent): boolean =>
  (e.summary ?? '').startsWith(TITLE) || (e.description ?? '').includes(EVENT.scriptFooter);

/** docs/24: untagged, not cancelled, same start, with the script's title or sheet line. */
export function isScriptEvent(e: GoogleListedEvent, startsAt: string): boolean {
  return isLive(e) && startsAtSame(e, startsAt) && looksScripted(e);
}

/**
 * The duplicate guard: before the platform INSERTS an event for an imported lesson, it lists that
 * calendar's events overlapping the lesson start. Read-only: the script's event is never edited or
 * deleted.
 */
export async function scriptEventAt(
  google: GoogleClient,
  input: { calendarId: string; startsAt: string },
): Promise<boolean> {
  const start = new Date(input.startsAt);
  const timeMin = start.toISOString();
  const timeMax = new Date(start.getTime() + 60_000).toISOString();
  const found = await google.listEvents({ calendarId: input.calendarId, timeMin, timeMax });
  return found.some((e) => isScriptEvent(e, input.startsAt));
}
