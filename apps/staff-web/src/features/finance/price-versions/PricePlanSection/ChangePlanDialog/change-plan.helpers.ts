import type { PriceListVersions, StudentPricePlan } from '@ab/shared';
import { t } from '@ab/web-kit';
import { publishedLine, versionText } from '@/features/finance/price-versions/version-text';
import type { VersionOption } from './ChangePlanDialog.types';

type Version = PriceListVersions['versions'][number];

/** The current version and the student's own are marked: the two the admin decides between. */
function markedName(v: Version, plan: StudentPricePlan): string {
  const p = t.priceVersions.plan;
  const name = versionText(t.priceVersions.version, v.version);
  const marks = [
    v.id === plan.current.id ? p.optionCurrent : null,
    v.id === plan.pinned?.id ? p.optionOwn : null,
  ];
  const mark = (text: string, m: string | null) => (m ? m.replace('{version}', text) : text);
  return marks.reduce<string>(mark, name);
}

/** Every version newest first, each with its publish day so the admin knows which is which. */
export const versionOptions = (
  data: PriceListVersions | undefined,
  plan: StudentPricePlan,
): VersionOption[] =>
  (data?.versions ?? []).map((v) => ({
    value: v.id,
    label: `${markedName(v, plan)} · ${publishedLine(v)}`,
  }));
