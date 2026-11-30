import type { StatementAction } from '@ab/client-core';
import type { AssistantStatementView } from '@ab/money';
import { View } from 'react-native';
import { ErrorLine } from '@ab/mobile-kit';
import { InlineConfirm } from '@/core/ui/feedback/InlineConfirm';
import { ReasonConfirm } from './ReasonConfirm';
import { StatementButtons } from './StatementButtons';
import { askText } from '@/assistants/statements/hooks/ask-text';
import type { StatementCan } from '@/assistants/statements/hooks/statement-can';
import { useStatementAsk } from '@/assistants/statements/hooks/use-statement-ask';

interface StatementActionBarProps {
  statement: AssistantStatementView;
  can: StatementCan;
  linesOpen: boolean;
  onLines: () => void;
  onPay: () => void;
  onNotice: (text: string) => void;
}

/** As the web: approve and reopen ask once, un-pay asks why, pay opens the form. */
export function StatementActionBar({
  statement: s,
  can,
  linesOpen,
  onLines,
  onPay,
  onNotice,
}: StatementActionBarProps) {
  const { asking, setAsking, busy, run, cancel, errorText } = useStatementAsk(s.id, onNotice);
  const error = errorText === null ? null : <ErrorLine message={errorText} />;
  if (asking === 'unpay') {
    return (
      <View style={{ gap: 8 }}>
        <ReasonConfirm
          message={askText('unpay', s).message}
          confirmLabel={askText('unpay', s).label}
          busy={busy}
          onConfirm={(reason) => run('unpay', reason)}
          onCancel={cancel}
        />
        {error}
      </View>
    );
  }
  if (asking) {
    const ask = askText(asking, s);
    return (
      <View style={{ gap: 8 }}>
        <InlineConfirm
          message={ask.message}
          confirmLabel={ask.label}
          busy={busy}
          onConfirm={() => run(asking)}
          onCancel={cancel}
        />
        {error}
      </View>
    );
  }
  const act: Record<Exclude<StatementAction, 'receipt'>, () => void> = {
    details: onLines,
    pay: onPay,
    approve: () => setAsking('approve'),
    reopen: () => setAsking('reopen'),
    unpay: () => setAsking('unpay'),
  };
  return (
    <StatementButtons statement={s} can={can} linesOpen={linesOpen} onAction={(a) => act[a]()} />
  );
}
