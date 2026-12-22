import { crmFieldsQuery, crmImportQuery, crmTagsQuery } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { usePermissions } from '@ab/web-kit';
import { catalogCalls, useContactsOn, useContactsPeople } from '@/features/messaging/contacts/api';
import { IMPORT_STEPS, type ImportStep } from './import-step.schemas';
import { liveItems, shownAt } from './import-page.helpers';
import { useImportActions } from './use-import-actions';
import { useImportChoices } from './use-import-choices';

/**
 * The CSV wizard (contacts.import): upload → match the columns → review → import. The run's
 * progress is the import read, which the contact.import_finished event refreshes (no polling).
 */
export function useImportPage() {
  const { can } = usePermissions();
  const shown = useContactsOn() && can('contacts.import');
  const [step, go] = useState<ImportStep>('upload');
  const [id, setId] = useState<string | null>(null);
  const read = useQuery({ ...crmImportQuery(catalogCalls, String(id)), enabled: id !== null });
  const fields = useQuery({ ...crmFieldsQuery(catalogCalls), enabled: shown });
  const tags = useQuery({ ...crmTagsQuery(catalogCalls), enabled: shown });
  const { people, me } = useContactsPeople();
  const c = useImportChoices();
  const actions = useImportActions({ id, choices: c.choices, seed: c.seed, go, setId });
  return {
    shown,
    step,
    at: IMPORT_STEPS.indexOf(step),
    mapping: shownAt(read.data, step, 'map'),
    reviewing: shownAt(read.data, step, 'review'),
    running: shownAt(read.data, step, 'run'),
    fields: liveItems(fields.data),
    tags: liveItems(tags.data),
    people,
    me,
    canNewTag: can('tags.manage'),
    choices: c.choices,
    change: c.set,
    back: (to: ImportStep) => go(to),
    ...actions,
  };
}
