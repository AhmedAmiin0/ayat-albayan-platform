import { FormAlert, ListSkeleton, Pager, t } from '@ab/web-kit';
import { FEEDBACK_PAGE_SIZE } from '@/features/teaching/feedback/api';
import { FeedbackTable } from '@/features/teaching/feedback/FeedbackTable';
import type { FeedbackResponsesProps } from './FeedbackResponses.types';

/** The paged answers; the table stays when a filter matches nothing so it can be cleared. */
export function FeedbackResponses({ list, page, onPage, table }: FeedbackResponsesProps) {
  if (list.isError) return <FormAlert>{t.feedback.listError}</FormAlert>;
  if (!list.data) return <ListSkeleton />;
  return (
    <>
      <FeedbackTable rows={list.data.items} showTeacher {...table} />
      <Pager page={page} total={list.data.total} pageSize={FEEDBACK_PAGE_SIZE} onPage={onPage} />
    </>
  );
}
