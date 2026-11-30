import type { AssistantStatementView } from '@ab/money';

export interface StatementPayingProps {
  statement: AssistantStatementView;
  onDone: () => void;
  onCancel: () => void;
}
