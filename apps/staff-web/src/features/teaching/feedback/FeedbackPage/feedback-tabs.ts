import { counted } from '@ab/core';
import { t, type BarListRow, type TabOption } from '@ab/web-kit';
import type { ServerListPatch } from '@/lib/list/server-list-search';
import { avgText, pctText } from '@/features/teaching/feedback/TeacherAverages';
import type { TeacherFeedbackSummary } from '@/features/teaching/feedback/types';
import type { FeedbackTab } from './feedback-tab.schemas';

export const FEEDBACK_TABS_ID = 'feedback';

export const feedbackTabs = (teachers?: number): TabOption<FeedbackTab>[] => [
  { value: 'responses', label: t.feedback.tabs.responses },
  { value: 'teachers', label: t.feedback.tabs.teachers, count: teachers },
];

/** The route's search for a tab: the default tab leaves `?tab=` out. */
export const feedbackTabSearchOf = (tab: FeedbackTab) => ({
  tab: tab === 'responses' ? undefined : tab,
});

/** One bar per teacher on 0..5; its name opens the responses filtered by that teacher. */
export const averageRows = (
  summary: readonly TeacherFeedbackSummary[],
  onSearch: (patch: ServerListPatch) => void,
): BarListRow[] =>
  summary.map((s) => ({
    key: s.teacher.id,
    label: s.teacher.name,
    value: s.avg_rating,
    valueLabel: [
      `${avgText(s.avg_rating)} / 5`,
      counted(t.feedback.total, s.n),
      `${t.feedback.yesPct} ${pctText(s.recommend_yes_pct)}`,
    ].join(' · '),
    onSelect: () => onSearch({ f_teacher: s.teacher.id, page: undefined, tab: undefined }),
  }));
