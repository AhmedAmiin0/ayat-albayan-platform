import { crmPipelinesQuery, crmPipelinesWriteMutation } from '@ab/client-core';
import { PUBLIC_CONFIG_QUERY_KEY, type CrmPipelineSource } from '@ab/settings';
import { pipelinesRefusalSchema } from '@ab/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, t } from '@ab/web-kit';
import { useId } from 'react';
import { useCrmWrite } from '@/features/messaging/contacts';
import { dealCalls, pipelinesCalls } from '@/features/sales/pipeline/api';
import type { SourceCellProps } from './SourceCell.types';

const S = t.crm.pipeline.source;
const E = t.crm.pipeline.errors;
const sourceWrite = crmPipelinesWriteMutation(pipelinesCalls.source);

const errorText = (error: unknown): string | null => {
  if (error === null) return null;
  const body = error instanceof ApiError ? pipelinesRefusalSchema.safeParse(error.body) : null;
  return body?.success === true ? E[body.data.code] : t.crm.pipeline.stagesPage.failed;
};

/**
 * The stage source of the pipeline row: read from GET /crm/pipelines (asked only while the
 * section is on), saved by PUT, which reloads the public settings so every page follows it.
 */
export function useSourceCell({ on, canWrite }: SourceCellProps) {
  const client = useQueryClient();
  const view = useQuery({ ...crmPipelinesQuery(dealCalls), enabled: on });
  const save = useCrmWrite(sourceWrite, {
    onAnswer: () => void client.invalidateQueries({ queryKey: PUBLIC_CONFIG_QUERY_KEY }),
  });
  const usable = view.data?.pipelines.some((p) => p.usable) === true;
  const source = view.data?.source;
  return {
    ...{ name: useId(), source, usable },
    shown: on && source !== undefined,
    canWrite,
    error: errorText(save.error),
    options: [
      { value: 'lead_status' as const, label: S.leadStatus },
      { value: 'custom' as const, label: S.custom, disabled: !usable },
    ],
    current: source === 'custom' ? S.custom : S.leadStatus,
    busy: save.isPending,
    pick: (source: CrmPipelineSource) => save.mutate({ source }),
  };
}
