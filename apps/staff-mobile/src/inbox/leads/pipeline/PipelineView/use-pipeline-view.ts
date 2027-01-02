import { useQueryClient } from '@tanstack/react-query';
import { t } from '@ab/mobile-kit';
import { reloadSource, sourceChanged } from '@/inbox/leads/pipeline/pipeline-source';
import { useMoveNotice } from '@/inbox/leads/pipeline/hooks';
import { usePipelineAccess } from '@/inbox/leads/pipeline/use-pipeline-access';

/** The source in use, and its watch: 409 source_changed reloads it and says why. */
export function usePipelineView() {
  const client = useQueryClient();
  const { notice, say } = useMoveNotice();
  return {
    custom: usePipelineAccess().custom,
    notice,
    watch: (error: unknown) => {
      if (!sourceChanged(error)) return;
      say(t.crm.pipeline.errors.source_changed);
      void reloadSource(client);
    },
  };
}
