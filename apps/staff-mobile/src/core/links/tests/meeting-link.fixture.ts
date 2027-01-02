import { mockApi } from './link-harness.fixture';
import { ApiError } from '@ab/client-core';
import { staffMeetingLinkPath } from '@ab/shared';
import { staffLinkRedirect } from '@/core/links/staff-link-redirect';

export const MEETING = '33333333-3333-4333-8333-333333333333';
/** The personal token of a teacher invited by number. */
export const PERSONAL = 'Ab_-0123456789012345678901234567890123456789'.slice(0, 43);
export const MEETING_ROOM = `room meeting ${MEETING}`;

/** The link as it was sent, by the meeting's id or a personal token. */
export const linkOf = (key: string): string =>
  `https://api.ayatalbayan.com${staffMeetingLinkPath(key)}`;
/** The app's own route for that link, for a cold start. */
export const routeOf = (key: string): string => staffLinkRedirect(linkOf(key));

export const meetingReads = () =>
  mockApi.reads().filter((read) => read.path.startsWith('/meetings/by-link/'));
export const meetingJoins = () =>
  mockApi.writes().filter((write) => write.path === `/meetings/${MEETING}/join`);

export const refuse =
  (status: number, body: object = {}) =>
  (): Promise<never> =>
    Promise.reject(new ApiError(status, body));
export const notOpenYet = refuse(403, {
  code: 'join_not_open_yet',
  opens_at: '2026-11-06T11:45:00.000Z',
});
/** A request that never reached the server. */
export const noNetwork = (): Promise<never> =>
  Promise.reject(new TypeError('Network request failed'));
