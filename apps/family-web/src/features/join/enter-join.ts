import { id } from '@ab/core';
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
 * /join/<lesson> from a WhatsApp reminder (docs/71 Part 3): signed out → the code login, back to
 * /lesson/<id>; a family login → that page. A staff login, signed out by the guard, stays for the
 * «wrongApp» notice. Only a uuid becomes part of the way back.
 */
export async function enterJoin(queryClient: QueryClient, lessonId: string): Promise<void> {
  const parsed = lessonIdSchema.safeParse(lessonId);
  if (!parsed.success) {
    redirect({ to: '/portal', replace: true, throw: true });
    return;
  }
  const visitor = await requireFamily(queryClient, `/lesson/${parsed.data}`);
  JOIN[visitor](parsed.data);
}
