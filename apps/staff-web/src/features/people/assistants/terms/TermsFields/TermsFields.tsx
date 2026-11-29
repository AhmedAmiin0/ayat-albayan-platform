import { CommissionFields } from './CommissionFields';
import { SalaryFields } from './SalaryFields';
import type { TermsFieldsProps } from './TermsFields.types';

/** The salary block, then the commission block (type, value, fixed currency, start day). */
export function TermsFields(props: TermsFieldsProps) {
  return (
    <>
      <SalaryFields {...props} />
      <CommissionFields {...props} />
    </>
  );
}
