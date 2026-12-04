import { t, AppText, type, useTheme } from '@ab/mobile-kit';
import { LessonTimesStep } from '@/booking';
import type { CourseChangeBodyProps } from '@/sales-course/change/CourseChangeFlow/CourseChangeBody/CourseChangeBody.types';
import { daysText } from '@/sales-course/lib/course-days';

/** The course's current days, then the free times to pick the new ones from. */
export function ChangeSlotStep({ student, course, target, flow }: CourseChangeBodyProps) {
  const { color } = useTheme();
  const note = {
    fontFamily: type.ui[500],
    fontSize: type.size.sm,
    lineHeight: type.lineHeight(type.size.sm),
    color: color.ink2,
  };
  const current = daysText(course.days, course.tz, flow.viewer);
  return (
    <>
      <AppText style={{ ...note, color: color.ink }}>
        {t.booking.courseChange.currentDays.replace('{days}', current)}
      </AppText>
      <AppText style={note}>{t.booking.courseChange.changeHint}</AppText>
      <LessonTimesStep
        teacherId={target?.teacherId ?? course.teacherId}
        opens={flow.opens}
        tz={course.tz}
        durationMin={course.durationMin}
        from={flow.from}
        exclude={{ course: course.subscriptionId, studentIds: [student.id] }}
        multi={flow.multi}
      />
    </>
  );
}
