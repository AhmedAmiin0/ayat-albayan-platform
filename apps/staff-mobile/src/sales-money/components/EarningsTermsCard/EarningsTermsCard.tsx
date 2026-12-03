import type { AssistantTermsView } from '@ab/money';
import { t, type, useTheme, AppText } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { CardTitle } from '@/sales-money/components/CardTitle';
import { MoneyCard } from '@/sales-money/components/MoneyCard';
import { termsLines } from './terms-lines';

/** Read-only. */
export function EarningsTermsCard({ terms }: { terms: AssistantTermsView | null }) {
  const { color } = useTheme();
  const lines = termsLines(terms);
  const body = {
    fontFamily: type.ui[400],
    fontSize: type.size.sm,
    color: color.ink,
    fontVariant: ['tabular-nums' as const],
  };
  return (
    <MoneyCard>
      <CardTitle>{t.assistantPortal.earnings.terms}</CardTitle>
      {lines.none ? <Note>{t.assistantPortal.earnings.noTerms}</Note> : null}
      {lines.salary ? <AppText style={body}>{lines.salary}</AppText> : null}
      {lines.commission ? <AppText style={body}>{lines.commission}</AppText> : null}
      {lines.commissionNote ? <Note>{lines.commissionNote}</Note> : null}
      {lines.noCommission ? <Note>{t.assistantPortal.earnings.noCommission}</Note> : null}
    </MoneyCard>
  );
}
