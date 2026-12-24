import { router, useLocalSearchParams } from 'expo-router';
import { backWithin } from '@/core/nav/back-within';
import { routeOwnerSchema, type RouteOwner } from '@ab/catalog';
import { courseObstacleSchema, type CourseObstacle } from '@ab/shared';
import { useState } from 'react';
import { ScrollView } from 'react-native';
import { z } from 'zod';
import { bookFailure, isCodedRefusal } from '@/booking';
import { BookingModeProvider } from '@/booking/shared/booking-mode';
import {
  t,
  AppText,
  Button,
  BackButton,
  EmptyState,
  ErrorState,
  Screen,
  ScreenHeader,
} from '@ab/mobile-kit';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { inTree, useTreeBase } from '@/core/nav/tree-base';
import { CourseChangeFlow } from '@/sales-course/change/CourseChangeFlow';
import { CurrentCourse } from '@/sales-course/change/CurrentCourse';
import { CourseWizard } from '@/sales-course/components/CourseWizard';
import { useCourseMode } from '@/sales-course/hooks/use-course-mode';
import { useCourseView, type CourseViewState } from '@/sales-course/hooks/use-course-view';

type Params = { studentId?: string; phone?: string; subscriptionId?: string };

const TEXTS = { ...t.booking.courseBlocked, length_unknown: t.booking.courseLengthUnknown };

/** Staff who book are told where to act instead of being sent to the admin. */
const BLOCK_TEXTS = z
  .record(routeOwnerSchema, z.record(courseObstacleSchema, z.string()))
  .readonly()
  .decode({ sales: TEXTS, admin: { ...TEXTS, ...t.booking.courseBlockedAdmin } });

/** The change flow runs on the assistant's routes; staff change a course from the course card. */
const changesHere = (mode: RouteOwner): boolean => mode === 'sales';

/** R-ASST-01: a blocked student shows why; an existing course offers the change flow instead. */
export function CourseScreen() {
  const params = useLocalSearchParams<Params>();
  const mode = useCourseMode();
  const { course, view, block } = useCourseView(params.studentId ?? '', mode);
  const base = useTreeBase();
  const [changing, setChanging] = useState(false);
  const current = changesHere(mode) ? (view?.current ?? null) : null;
  const leave = () => backWithin(inTree(base, '/inbox'));
  const { phone, subscriptionId } = params;
  const transfer =
    phone && subscriptionId
      ? () => router.replace(inTree(base, { pathname: '/inbox/sales-transfer', params: { phone, subscriptionId } }))
      : undefined;
  const change = current ? { course: current, open: () => setChanging(true) } : undefined;
  // An existing course shown with the change action answers course_exists, so no refusal line.
  const refusal = change && block === 'course_exists' ? null : block;
  const content = () => {
    if (view && current && changing) {
      return (
        <CourseChangeFlow
          student={view.student}
          course={current}
          onLeave={() => setChanging(false)}
          onDone={leave}
        />
      );
    }
    if (view && !block)
      return <CourseWizard view={view} onLeave={leave} transfer={transfer} change={change} />;
    return (
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 16, paddingBottom: 32 }}>
        <ScreenHeader
          title={t.booking.courseDays}
          {...(view ? { subtitle: `${view.student.name} · ${view.student.code}` } : {})}
          leading={<BackButton onPress={leave} />}
        />
        <CourseStatus course={course} block={refusal} missing={!params.studentId} mode={mode} />
        {change ? (
          <CurrentCourse course={change.course} onChange={change.open} secondary={!!transfer} />
        ) : null}
        {transfer ? <Button label={t.salesMoney.stepTransfer} onPress={transfer} /> : null}
      </ScrollView>
    );
  };
  return (
    <Screen>
      <BookingModeProvider value={mode}>{content()}</BookingModeProvider>
    </Screen>
  );
}

interface CourseStatusProps {
  course: CourseViewState['course'];
  block: CourseObstacle | null;
  /** A link without a student. */
  missing: boolean;
  mode: RouteOwner;
}

/**
 * Why there is no wizard: no student, loading, the course she cannot book, or a failed read: a refusal
 * (403 not_your_student, 404 student_not_found) shows its line with no retry, anything else retries.
 */
function CourseStatus({ course, block, missing, mode }: CourseStatusProps) {
  const cycle = useClockCycle();
  const tz = useViewerTz();
  if (missing) return <EmptyState title={t.common.notFound} />;
  if (course.isError) {
    const failure = bookFailure(course.error, cycle, tz);
    if (failure.kind === 'error' && isCodedRefusal(course.error)) return <EmptyState title={failure.text} />;
    const message = failure.kind === 'error' || failure.kind === 'invoice' ? failure.text : t.common.error;
    return <ErrorState message={message} onRetry={() => void course.refetch()} />;
  }
  if (block) return <EmptyState title={BLOCK_TEXTS[mode][block]} />;
  return course.isPending ? <AppText>{t.common.loading}</AppText> : null;
}
