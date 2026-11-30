import { ScrollView } from 'react-native';
import { PayStatementForm } from '@/assistants/statements/components/PayStatementForm';
import type { StatementPayingProps } from './StatementPaying.types';

/** The pay form in place of the list, scrolling above the keyboard. */
export function StatementPaying({ statement, onDone, onCancel }: StatementPayingProps) {
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingBottom: 32 }}
      keyboardShouldPersistTaps="handled"
    >
      <PayStatementForm statement={statement} onDone={onDone} onCancel={onCancel} />
    </ScrollView>
  );
}
