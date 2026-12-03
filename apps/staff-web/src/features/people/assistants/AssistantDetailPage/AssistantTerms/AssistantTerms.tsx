import { t } from '@ab/web-kit';
import { TermsEditor } from '@/features/people/assistants/terms/TermsEditor';
import { commissionText, salaryText } from '@/features/people/assistants/terms/terms-summary';
import type { AssistantTermsProps } from './AssistantTerms.types';

/** The form for those who may write assistant pay, the plain terms for everyone else. */
export function AssistantTerms({ assistant, canWrite }: AssistantTermsProps) {
  if (canWrite) return <TermsEditor key={assistant.id} assistant={assistant} />;
  return (
    <dl className="flex flex-wrap gap-x-7 gap-y-2 text-sm">
      <dt className="text-xs text-ink-3">{t.assistants.salary}</dt>
      <dd>{salaryText(assistant.terms.salary)}</dd>
      <dt className="text-xs text-ink-3">{t.assistants.commission}</dt>
      <dd>{commissionText(assistant.terms.commission)}</dd>
    </dl>
  );
}
