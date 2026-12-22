import { crmContactGone, crmFieldsQuery, crmImportQuery, crmTagsQuery } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { usePermissions } from '@ab/web-kit';
import { catalogCalls, useContactsOn, useContactsPeople } from '@/features/messaging/contacts/api';
import type { ImportPageProps } from './ImportPage.types';
import { IMPORT_STEPS, type ImportStep } from './import-step.schemas';
import { liveItems, openImport, shownAt, stepOf } from './import-page.helpers';
import { useImportActions } from './use-import-actions';
import { useImportChoices } from './use-import-choices';

/**
 * The CSV wizard (contacts.import): upload → match the columns → review → import. The import id
 * lives in the route; the run is the import read, refreshed by contact.import_finished (events,
 * not polling) and read fresh each time the screen opens.
 */
export function useImportPage({ importId, onImportId }: ImportPageProps) {
  const { can } = usePermissions();
  const shown = useContactsOn() && can('contacts.import');
  const [chosen, go] = useState<ImportStep>('map');
  const open = importId !== null;
  const read = useQuery({
    ...crmImportQuery(catalogCalls, String(importId)),
    enabled: shown && open,
    refetchOnMount: 'always',
  });
  const imp = openImport(importId, read.data);
  const step = stepOf({ imp, open, chosen });
  const fields = useQuery({ ...crmFieldsQuery(catalogCalls), enabled: shown });
  const tags = useQuery({ ...crmTagsQuery(catalogCalls), enabled: shown });
  const { people, me } = useContactsPeople(shown);
  const c = useImportChoices(imp);
  const actions = useImportActions({ id: importId, choices: c.choices, go, setId: onImportId });
  return {
    shown,
    step,
    open,
    read,
    gone: crmContactGone(read.error),
    at: IMPORT_STEPS.indexOf(step),
    mapping: shownAt(imp, step, 'map'),
    reviewing: shownAt(imp, step, 'review'),
    running: shownAt(imp, step, 'run'),
    fields: liveItems(fields.data),
    tags: liveItems(tags.data),
    people,
    me,
    choices: c.choices,
    change: c.set,
    ...actions,
  };
}
