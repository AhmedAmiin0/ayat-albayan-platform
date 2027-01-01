import { id } from '@ab/core';
import { meetingLinkToken } from '@ab/shared';
import { env } from '@ab/web-kit';
import type { QueryClient } from '@tanstack/react-query';
import { redirect } from '@tanstack/react-router';
import type { AppSide as Visitor } from '@ab/catalog';
import { requireFamily } from '@/features/shell';

const lessonIdSchema = id();

// `replace`: the browser's back button returns to WhatsApp, not to the link that bounced.
const JOIN: Readonly<Record<Visitor, (lessonId: string) => void>> = {
  family: (lessonId) =>
    redirect({
      to: '/lesson/$lessonId',
      params: { lessonId },
      search: { studentId: '' },
      replace: true,
      throw: true,
    }),
  staff: () => undefined,
};

/**
 * A meeting invitation's link (docs/81 §6), for everyone and before any guard: the web page of the
 * meeting is on the staff host. The target holds only the matched token and the configured origin.
 */
function leaveForMeeting(segment: string): void {
  const token = meetingLinkToken.safeParse(segment);
  if (!token.success || !env.staffOrigin) return;
  redirect({ href: `${env.staffOrigin}/m/${token.data}`, replace: true, throw: true });
}

/**
 * /join/<lesson> from a WhatsApp reminder (docs/71 Part 3): signed out → the code login, back to
 * /lesson/<id>; a family login → that page. A staff login, signed out by the guard, stays for the
 * «wrongApp» notice. Only a uuid becomes part of the way back; a meeting's token leaves first.
 */
export async function enterJoin(queryClient: QueryClient, lessonId: string): Promise<void> {
  leaveForMeeting(lessonId);
  const parsed = lessonIdSchema.safeParse(lessonId);
  if (!parsed.success) {
    redirect({ to: '/portal', replace: true, throw: true });
    return;
  }
  const visitor = await requireFamily(queryClient, `/lesson/${parsed.data}`);
  JOIN[visitor](parsed.data);
}
