import type { TermsForm } from '@/features/people/assistants/terms/terms-form';

export interface CommissionTypeFieldProps {
  value: TermsForm['commType'];
  onChange: (commType: TermsForm['commType']) => void;
}
