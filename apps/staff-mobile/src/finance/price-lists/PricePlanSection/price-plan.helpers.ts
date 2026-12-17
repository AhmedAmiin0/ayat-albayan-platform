import type { PriceListVersion, StudentPricePlan } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import { versionTitle } from '@/finance/price-lists/version-text';

const w = t.mobilePriceLists;

const refTitle = (ref: { version: number } | null): string =>
  ref === null ? w.plan.notPinned : versionTitle(ref.version);

/** The pills: every version, the current one marked. */
const versionPills = (versions: readonly PriceListVersion[]) =>
  versions.map((v, i) => ({
    value: v.id,
    label: i === 0 ? `${versionTitle(v.version)} · ${w.current}` : versionTitle(v.version),
  }));

interface PlanState {
  plan: StudentPricePlan;
  list: readonly PriceListVersion[];
  picking: boolean;
  picked: string;
}

/** The rows' words and the version a confirm would move to: never the pinned one. */
export function planView({ plan, list, picking, picked }: PlanState) {
  const isTarget = (v: PriceListVersion) => picking && v.id === picked && v.id !== plan.pinned?.id;
  const target = list.find(isTarget);
  return {
    pinnedText: refTitle(plan.pinned),
    notPinned: plan.pinned === null,
    currentText: refTitle(plan.current),
    pills: versionPills(list),
    question: target === undefined ? null : w.plan.confirm.replace('{n}', String(target.version)),
    cancelOnly: picking && target === undefined,
  };
}
