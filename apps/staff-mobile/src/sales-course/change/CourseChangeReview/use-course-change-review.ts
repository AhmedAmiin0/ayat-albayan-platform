import { type, useTheme } from '@ab/mobile-kit';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { useCourseChangeCheck } from '@/sales-course/change/change-queries';
import { useOverride } from '@/sales-course/change/OverrideField';
import type { CourseChangeReviewProps } from './CourseChangeReview.types';
import { reviewTexts } from './review-texts';

export function useCourseChangeReview(props: CourseChangeReviewProps) {
  const { course, picks, body, target } = props;
  const cycle = useClockCycle();
  const tz = useViewerTz();
  const { color } = useTheme();
  const check = useCourseChangeCheck(body, target?.calls);
  const need = course.perWeek ?? course.days.length;
  const override = useOverride({ target, check });
  const line = {
    fontFamily: type.ui[500],
    fontSize: type.size.sm,
    lineHeight: type.lineHeight(type.size.sm),
    color: color.ink,
  };
  return {
    check,
    override,
    line,
    muted: { ...line, color: color.ink2 },
    texts: reviewTexts(course, body, { tz, cycle }),
    ready: body !== null && picks.length === need && !override.blocked,
  };
}
