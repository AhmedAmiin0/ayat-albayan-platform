import { router } from 'expo-router';
import { t, useHolds } from '@ab/mobile-kit';
import { useStudentHref } from '@/core/nav/tree-base';
import { payablePackages, useStudentBalance } from '@/payments';
import { ActionRow } from '@/students/course-card/ActionRow';

/** Needs payments.write and a package to pay: the current one, or a stopped one that owes. */
export function PayRow({ studentId }: { studentId: string }) {
  const allowed = useHolds('payments.write');
  const balance = useStudentBalance(studentId).data;
  const to = useStudentHref();
  if (!allowed || !balance || payablePackages(balance).length === 0) return null;
  return (
    <ActionRow
      title={t.courseCard.pay}
      hint={balance.current ? t.courseCard.hints.pay : t.courseCard.hints.payOlder}
      onPress={() => router.push(to(`/students/payment/${studentId}`))}
    />
  );
}
