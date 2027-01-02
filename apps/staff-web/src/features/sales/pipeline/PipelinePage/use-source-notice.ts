import { crmPipelineKeys } from '@ab/client-core';
import { PUBLIC_CONFIG_QUERY_KEY } from '@ab/settings';
import { useQueryClient } from '@tanstack/react-query';
import { t } from '@ab/web-kit';
import { useState } from 'react';

/**
 * The stage source changed while the page was open (409 source_changed): reload the public
 * settings, so the page follows the source in use, and every pipeline read; say why.
 */
export function useSourceNotice() {
  const client = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);
  const changed = () => {
    setNotice(t.crm.pipeline.errors.source_changed);
    void client.invalidateQueries({ queryKey: PUBLIC_CONFIG_QUERY_KEY });
    void client.invalidateQueries({ queryKey: crmPipelineKeys.all() });
  };
  return { notice, changed, dismiss: () => setNotice(null) };
}
