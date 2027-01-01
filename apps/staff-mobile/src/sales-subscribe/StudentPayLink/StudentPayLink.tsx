import { PackagePayLink } from '@/sales-subscribe/PackagePayLink';
import type { StudentPayLinkProps } from './StudentPayLink.types';
import { useStudentPayLink } from './use-student-pay-link';

/** The card link on the admin's student file, where any student may get one. */
export function StudentPayLink(props: StudentPayLinkProps) {
  const link = useStudentPayLink(props);
  return <PackagePayLink {...link} />;
}
