import { useState } from 'react';
import {
  integrationText,
  integrationsTabs,
  useIntegrationDrafts,
} from '@/features/platform/integrations';

export function useIntegrationsPage() {
  const [note, setNote] = useState<string | null>(null);
  const drafts = useIntegrationDrafts();
  return {
    note,
    setNote,
    clearNote: () => setNote(null),
    drafts,
    dirtyNames: drafts.keys.map((k) => integrationText(k).label),
    tabs: integrationsTabs(),
  };
}
