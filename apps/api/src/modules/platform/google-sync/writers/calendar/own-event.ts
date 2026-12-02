import { isOurEvent } from './event-format';
import { GoogleApiError, type GoogleClient, type GoogleEvent } from '@/modules/platform/google-sync/google-client.port';

/** An event still there to touch: not deleted outright, not cancelled in Google. */
export const isLive = (ev: GoogleEvent | null): ev is GoogleEvent =>
  ev !== null && ev.status !== 'cancelled';

/** Google answers 404 / 410 for an event that someone already deleted. */
export const isGoneError = (e: unknown): boolean =>
  e instanceof GoogleApiError && (e.status === 404 || e.status === 410);

/**
 * Deletes only an event that carries our tag for this lesson; `foreign` = not ours, left untouched.
 */
export async function deleteOwn(
  google: GoogleClient,
  input: { calendarId: string; eventId: string; lessonId: string },
): Promise<'deleted' | 'gone' | 'foreign'> {
  const ev = await google.getEvent({ calendarId: input.calendarId, eventId: input.eventId });
  if (!isLive(ev)) return 'gone';
  if (!isOurEvent(ev, input.lessonId)) return 'foreign';
  try {
    await google.deleteEvent({ calendarId: input.calendarId, eventId: input.eventId });
    return 'deleted';
  } catch (e) {
    if (isGoneError(e)) return 'gone';
    throw e;
  }
}
