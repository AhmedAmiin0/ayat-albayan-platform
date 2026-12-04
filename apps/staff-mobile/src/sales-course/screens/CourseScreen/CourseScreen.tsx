import type { ReactNode } from 'react';
import { BookingModeProvider } from '@/booking';
import { Screen } from '@ab/mobile-kit';
import { CourseChangeFlow } from '@/sales-course/change/CourseChangeFlow';
import { CourseWizard } from '@/sales-course/components/CourseWizard';
import { CourseFallback } from './CourseFallback';
import { useCourseScreen } from './use-course-screen';

const inSales = (node: ReactNode) => (
  <Screen>
    <BookingModeProvider value="sales">{node}</BookingModeProvider>
  </Screen>
);

/** R-ASST-01: a blocked student shows why; an existing course offers the change flow instead. */
export function CourseScreen() {
  const s = useCourseScreen();
  const { view, current, leave, transfer, change } = s;
  if (view && current && s.changing) {
    return inSales(
      <CourseChangeFlow
        student={view.student}
        course={current}
        onLeave={s.stopChanging}
        onDone={leave}
      />,
    );
  }
  if (view && !s.block) {
    return inSales(
      <CourseWizard view={view} onLeave={leave} transfer={transfer} change={change} />,
    );
  }
  return inSales(<CourseFallback {...s} />);
}
