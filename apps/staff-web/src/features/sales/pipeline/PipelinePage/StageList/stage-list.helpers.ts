import { LEAD_STATUSES, type LeadStatus } from '@ab/catalog';
import { leadStatusStyle } from '@ab/money';
import { fill, stageLabel } from '@/features/sales/pipeline/api';
import { t } from '@ab/web-kit';

/** The stage chips: every stage with its count and its mark, at every width. */
export const stageTabs = (counts: Readonly<Record<LeadStatus, number>>) =>
  LEAD_STATUSES.map((stage) => ({
    value: stage,
    label: stageLabel(stage),
    count: counts[stage],
    mark: leadStatusStyle[stage],
    ariaLabel: fill(t.crm.pipeline.card.column, {
      stage: stageLabel(stage),
      count: String(counts[stage]),
    }),
  }));
