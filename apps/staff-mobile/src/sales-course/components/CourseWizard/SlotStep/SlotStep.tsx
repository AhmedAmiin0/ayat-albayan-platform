import { wallParts } from '@ab/schedule';
import { dayStartUtc, LessonTimesStep } from '@/booking';
import type { StepViewProps } from '@/sales-course/components/CourseWizard/CourseWizard.types';

/** The weekly times of the picked teacher, from the day the course opens. */
export function SlotStep({ wizard: w, view }: StepViewProps) {
  const { opensOn } = w;
  const from = opensOn ? { from: dayStartUtc(opensOn, view.student.tz).toISOString() } : {};
  return (
    <LessonTimesStep
      teacherId={w.teacher.id}
      tz={view.student.tz}
      durationMin={view.subscription?.duration ?? 45}
      opens={opensOn ?? wallParts(w.now, view.student.tz).date}
      {...from}
      multi={{
        picks: w.picks,
        onChange: w.setPicks,
        onNext: () => w.go('confirm'),
        need: view.perWeek ?? 0,
      }}
    />
  );
}
