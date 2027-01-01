import { meetingCreateResultSchema } from '@ab/schedule';
import { meetingLinkPath, meetingLinkToken } from '@ab/shared';
import type { APIRequestContext, Browser, Page } from '@playwright/test';
import { expect } from '../../core/fixtures';
import { USERS } from '../../core/users';
import { roomPage } from '../../teaching/classroom-live';
import { apiAs, tokenOf } from '../../teaching/lesson-flow';
import type { InvitedMeeting } from '../device.types';

// A meeting invitation as the local API makes it. Without a family host in the e2e WEB_ORIGIN the
// API answers the web's /m/<token>, so the app's own link is put together here from its token.

/** The host the family app claims: only text inside the phone's intent, never requested. */
const CLAIMED_HOST = 'https://family.ayatalbayan.com';

const tokenIn = (link: string | null | undefined): string =>
  meetingLinkToken.parse(new URL(link ?? '').pathname.split('/').at(-1));

/** A meeting that runs now with one student invited, and that student's personal link. */
export async function invitedMeeting(
  request: APIRequestContext,
  input: { title: string; studentId: string },
): Promise<InvitedMeeting> {
  const { title, studentId } = input;
  const call = apiAs(request, await tokenOf(USERS.admin.email, USERS.admin.password));
  const invitees = [{ kind: 'student', studentId }];
  const created = await call('post', '/meetings', { title, invitees });
  expect(created.status()).toBe(201);
  const { id, invitees: sent } = meetingCreateResultSchema.parse(await created.json());
  const token = tokenIn(sent[0]?.link);
  const linkWith = (t: string): string =>
    `${CLAIMED_HOST}${meetingLinkPath({ token: t, meetingId: id, studentId })}`;
  return { id, link: linkWith(token), brokenLink: linkWith(token.slice(0, -1)) };
}

/** The admin in the meeting's web room. */
export async function hostInMeeting(browser: Browser, meetingId: string): Promise<Page> {
  const host = await roomPage(browser, 'admin');
  await host.goto(`/meeting/${meetingId}`);
  return host;
}
