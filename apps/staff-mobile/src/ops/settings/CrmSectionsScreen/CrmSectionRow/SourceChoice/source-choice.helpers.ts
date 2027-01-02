import { apiErrorCode } from '@ab/client-core';
import type { CrmPipelineSource } from '@ab/settings';
import { pipelinesErrorSchema, type PipelinesView } from '@ab/shared';
import { type FilterPill, t } from '@ab/mobile-kit';

const S = t.crm.pipeline.source;

/** No usable pipeline (a live one with a live stage); unknown (not read) is not refused here. */
export const noneUsable = (view: PipelinesView | undefined): boolean =>
  view !== undefined && !view.pipelines.some((p) => p.usable);

/** The two sources; read only without settings.write, custom also while no pipeline is usable. */
export const sourceItems = (input: {
  writable: boolean;
  missing: boolean;
}): FilterPill<CrmPipelineSource>[] => [
  { value: 'lead_status', label: S.leadStatus, disabled: !input.writable },
  { value: 'custom', label: S.custom, disabled: !input.writable || input.missing },
];

/** A refused save in words: its pipeline code, else the sections' own failure. */
export function sourceErrorText(error: unknown): string {
  const code = pipelinesErrorSchema.safeParse(apiErrorCode(error));
  return code.success ? t.crm.pipeline.errors[code.data] : t.crmSections.saveError;
}
