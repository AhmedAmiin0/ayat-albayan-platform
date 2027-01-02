import { crmPipelineKeys } from '@ab/client-core';
import { PUBLIC_CONFIG_QUERY_KEY } from '@ab/settings';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usePublicConfig } from '@ab/mobile-kit';
import {
  pipelineSource,
  pipelinesQuery,
} from '@/ops/settings/CrmSectionsScreen/crm-sections-calls';
import { noneUsable, sourceErrorText, sourceItems } from './source-choice.helpers';
import type { SourceChoiceProps } from './SourceChoice.types';

/**
 * The stage source of the pipeline section (shown only while it is on, so GET /crm/pipelines
 * never meets a 404). A save touches no lead and no deal; the apps then read the public config
 * and every pipeline read again, so the view follows the new source.
 */
export function useSourceChoice({ canWrite }: SourceChoiceProps) {
  const client = useQueryClient();
  const source = usePublicConfig().crm_pipeline_source;
  const view = useQuery({ ...pipelinesQuery, staleTime: 0 });
  const save = useMutation({
    mutationFn: pipelineSource,
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: PUBLIC_CONFIG_QUERY_KEY }),
        client.invalidateQueries({ queryKey: crmPipelineKeys.all() }),
      ]),
  });
  const missing = noneUsable(view.data);
  return {
    items: sourceItems({ writable: canWrite && !save.isPending, missing }),
    value: source,
    missing,
    error: save.isError ? sourceErrorText(save.error) : null,
    pick: (next: typeof source) => save.mutate({ source: next }),
  };
}
