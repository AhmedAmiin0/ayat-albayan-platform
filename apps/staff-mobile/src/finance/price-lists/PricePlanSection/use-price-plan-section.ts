import { useState } from 'react';
import { t, type, useHolds, useTheme } from '@ab/mobile-kit';
import { useChangePlan, usePriceVersions, useStudentPricePlan } from '@/finance/price-lists/hooks';
import { planView } from './price-plan.helpers';
import type { PricePlanSectionProps } from './PricePlanSection.types';

const w = t.mobilePriceLists.plan;

/** The student's pinned and current versions; change plan picks one and asks before the PUT. */
export function usePricePlanSection({ studentId }: PricePlanSectionProps) {
  const { color } = useTheme();
  const manage = useHolds('pricing.manage');
  const plan = useStudentPricePlan(studentId, manage);
  const versions = usePriceVersions(manage);
  const change = useChangePlan(studentId);
  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const close = () => {
    setPicking(false);
    setPicked('');
  };
  const confirm = () =>
    change.mutate(picked, {
      onSuccess: (now) => {
        close();
        setNotice(w.saved.replace('{n}', String(now.pinned?.version ?? '')));
      },
    });
  const open = () => {
    setNotice(null);
    setPicking(true);
  };
  const list = versions.data?.versions ?? [];
  const view = plan.data ? planView({ plan: plan.data, list, picking, picked }) : null;
  return {
    view,
    valueStyle: { fontFamily: type.ui[600], fontSize: type.size.sm, color: color.ink },
    notice,
    picking,
    picked,
    busy: change.isPending,
    failed: change.isError,
    open,
    pick: setPicked,
    close,
    confirm,
  };
}
