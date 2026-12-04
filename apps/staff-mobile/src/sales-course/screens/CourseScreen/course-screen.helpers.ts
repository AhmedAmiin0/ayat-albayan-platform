import { router } from 'expo-router';
import type { BookFailure } from '@/booking';
import type { CourseBlock } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import { inTree, type TreeBase } from '@/core/nav/tree-base';

interface TransferParams {
  phone?: string | undefined;
  subscriptionId?: string | undefined;
}

/** A link that carries the paid subscription and its phone offers the transfer step. */
export function transferAction(base: TreeBase, { phone, subscriptionId }: TransferParams) {
  const pathname = '/inbox/sales-transfer';
  return phone && subscriptionId
    ? () => router.replace(inTree(base, { pathname, params: { phone, subscriptionId } }))
    : undefined;
}

/** An existing course shown with the change action answers course_exists, so no refusal line. */
export function shownRefusal(changeable: boolean, block: CourseBlock | null): CourseBlock | null {
  return changeable && block === 'course_exists' ? null : block;
}

const hasText = (failure: BookFailure): failure is Extract<BookFailure, { text: string }> =>
  failure.kind === 'error' || failure.kind === 'invoice';

/** A refusal (403 not_your_student, 404 student_not_found) has no retry; anything else retries. */
export function failureView(failure: BookFailure, coded: boolean) {
  const refusal = failure.kind === 'error' && coded;
  return { refusal, text: hasText(failure) ? failure.text : t.common.error };
}
