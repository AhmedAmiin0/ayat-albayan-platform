import { createFileRoute } from '@tanstack/react-router';
import { MyPayouts, TeacherPageGate } from '@/features/teaching/teacher';

export const Route = createFileRoute('/teacher/payouts')({ component: TeacherPayoutsRoute });

function TeacherPayoutsRoute() {
  return (
    <TeacherPageGate page="statements">
      <MyPayouts />
    </TeacherPageGate>
  );
}
