import type { DashboardResponse, ReceivablesView, TeacherEarningsSummaryView } from '@ab/money';
import { t } from '@ab/mobile-kit';
import { wholeText } from '@/finance/shared/format';

interface Card {
  label: string;
  value: string;
  tone: 'ink' | 'bad';
}

const DASH = '—';
const money = (n: number | undefined, currency?: string) =>
  n === undefined ? DASH : wholeText(n, currency);

/** Six cards: the year's four totals (reporting currency), owed to teachers (EGP), by students. */
export function summaryCards(
  finance: DashboardResponse['finance'] | undefined,
  dues: TeacherEarningsSummaryView | undefined,
  owed: ReceivablesView | undefined,
): Card[] {
  const f: Partial<DashboardResponse['finance']> = finance ?? {};
  const cur = f.currency ?? owed?.currency; // a figure shows only once its currency came with it
  return [...yearCards(f, cur), ...owedCards(dues, owed, cur)];
}

function yearCards(f: Partial<DashboardResponse['finance']>, cur: string | undefined): Card[] {
  const loss = (f.gross_margin ?? 0) < 0;
  return [
    { label: t.dashboard.revenue, value: money(f.revenue, cur), tone: 'ink' },
    { label: t.dashboard.teacherCost, value: money(f.teacher_cost, cur), tone: 'ink' },
    { label: t.dashboard.expenses, value: money(f.expenses, cur), tone: 'ink' },
    { label: t.dashboard.grossMargin, value: money(f.gross_margin, cur), tone: loss ? 'bad' : 'ink' },
  ];
}

function owedCards(
  dues: TeacherEarningsSummaryView | undefined,
  owed: ReceivablesView | undefined,
  cur: string | undefined,
): Card[] {
  const owedCurrency = owed?.currency ?? cur;
  return [
    { label: t.finance.teachersOwedKpi, value: money(dues?.totals.owed, 'EGP'), tone: 'ink' },
    { label: t.finance.receivablesKpi, value: money(owed?.total, owedCurrency), tone: 'ink' },
  ];
}
