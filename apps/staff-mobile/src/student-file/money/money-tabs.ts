import type { Can } from '@ab/mobile-kit';

type MoneyTab = 'payments' | 'invoices';

const TAB_PERMISSION = { payments: 'payments.read', invoices: 'invoices.read' } as const;
const TAB_ORDER: readonly MoneyTab[] = ['payments', 'invoices'];

/** The tabs the viewer may read, and the one to show when the picked tab is not among them. */
export function moneyTabs(can: Can, labels: Readonly<Record<MoneyTab, string>>) {
  const tabs = TAB_ORDER.filter((tab) => can(TAB_PERMISSION[tab])).map((value) => ({
    value,
    label: labels[value],
  }));
  const shownFor = (picked: MoneyTab): MoneyTab | undefined =>
    tabs.some((x) => x.value === picked) ? picked : tabs[0]?.value;
  return { tabs, shownFor };
}
