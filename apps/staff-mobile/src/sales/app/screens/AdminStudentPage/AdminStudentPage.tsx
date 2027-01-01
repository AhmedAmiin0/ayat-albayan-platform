import { StudentPayLink } from '@/sales-subscribe';
import { StudentScreen } from '@/students';

/** The admin's student file with the card link, composed here for SalesStudentPage's reason. */
export function AdminStudentPage() {
  return <StudentScreen packageLink={StudentPayLink} />;
}
