import type { StudentPricePlan } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import { usePermissions } from '@/features/people/auth';
import { studentPlanQuery } from '@/features/finance/price-versions/api';
import { versionText } from '@/features/finance/price-versions/version-text';
import { planVersionLabel } from './price-plan.helpers';
import type { PricePlanSectionProps } from './PricePlanSection.types';

/** Admins only (pricing.manage): others never read the plan. */
export function usePricePlanSection({ studentId }: PricePlanSectionProps) {
  const allowed = usePermissions().can('pricing.manage');
  const plan = useQuery({ ...studentPlanQuery(studentId), enabled: allowed });
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const data = plan.data ?? null;
  return {
    allowed,
    plan: data,
    failed: plan.isError,
    pinned: planVersionLabel(data?.pinned ?? null),
    latest: planVersionLabel(data?.current ?? null),
    open,
    openDialog: () => setOpen(true),
    closeDialog: () => setOpen(false),
    changed: (next: StudentPricePlan) => {
      setOpen(false);
      setNotice(versionText(t.priceVersions.plan.changed, (next.pinned ?? next.current).version));
    },
    notice,
    dismiss: () => setNotice(null),
  };
}
