import { useQuery } from '@tanstack/react-query';
import { teacherLabel } from '@ab/web-kit';
import { teacherOptionsQuery } from '@/features/people/students/api';
import { serverListProps, serverListState } from '@/lib/list/server-list-search';
import { feedbackListQuery, feedbackSummaryQuery } from '@/features/teaching/feedback/api';
import { FEEDBACK_LIST_KEYS } from '@/features/teaching/feedback/search';
import type { FeedbackPageProps } from './FeedbackPage.types';
import { averageRows, feedbackTabs } from './feedback-tabs';

export function useFeedbackPage({ search, onSearch }: FeedbackPageProps) {
  const state = serverListState(search, FEEDBACK_LIST_KEYS);
  const teachers = useQuery(teacherOptionsQuery);
  const summary = useQuery(feedbackSummaryQuery);
  const list = useQuery(feedbackListQuery(state));
  return {
    state,
    table: serverListProps(state, onSearch),
    list,
    summary,
    tabs: feedbackTabs(summary.data?.length),
    averages: averageRows(summary.data ?? [], onSearch),
    teacherOptions: (teachers.data ?? []).map((tc) => ({ value: tc.id, label: teacherLabel(tc) })),
  };
}
