import { useStudentBalance } from '@/payments';
import type { PackagePayLinkProps } from '@/sales-subscribe/PackagePayLink';
import type { StudentPayLinkProps } from './StudentPayLink.types';

/** The balance lists the packages oldest first; the button wants the newest unpaid one. */
export function useStudentPayLink(props: StudentPayLinkProps): PackagePayLinkProps {
  const packages = useStudentBalance(props.studentId).data?.packages ?? [];
  const untouched = packages.filter((pkg) => pkg.paid === 0);
  return {
    data: { student: { id: props.studentId }, subscriptions: [...untouched].reverse() },
    phone: props.phone,
    mine: true,
  };
}
