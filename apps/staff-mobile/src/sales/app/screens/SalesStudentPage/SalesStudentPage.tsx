import { SalesStudentScreen } from '@/sales/sales';
import { PackagePayLink } from '@/sales-subscribe';

/**
 * The student file with the card link of an unpaid package. The link needs the link sheet of
 * sales-subscribe, which depends on sales/sales: composing them here keeps sales/sales from
 * importing sales-subscribe back (an import cycle).
 */
export function SalesStudentPage() {
  return <SalesStudentScreen packageLink={PackagePayLink} />;
}
