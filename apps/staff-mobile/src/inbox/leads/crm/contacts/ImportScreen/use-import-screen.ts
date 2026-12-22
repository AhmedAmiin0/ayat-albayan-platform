import { crmImportQuery } from '@ab/client-core';
import { CRM_IMPORT_MAX_BYTES, type CrmImport } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { backWithin } from '@/core/nav/back-within';
import { useTreeBase } from '@/core/nav/tree-base';
import { catalogCalls, catalogWrites } from '@/inbox/leads/crm/contacts/contacts-api';
import { contactsHref } from '@/inbox/leads/crm/contacts/contact-links';
import { contactErrorText } from '@/inbox/leads/crm/contacts/contact-words';
import { useContactsAccess } from '@/inbox/leads/crm/contacts/use-contacts-access';
import { useContactsWrite } from '@/inbox/leads/crm/contacts/use-contacts-write';
import { csvPicker } from './picker';
import { firstChoices, settingsOf } from './import-settings';
import { importSteps } from './import-steps';
import type { ImportChoices, ImportStep } from './ImportScreen.types';

const STEPS = ['pick', 'map', 'review', 'run'] as const;

/** «Step 2 of 4: …» in words. */
const stepText = (step: ImportStep): string =>
  t.crm.contacts.phone.import.stepOf
    .replace('{n}', String(STEPS.indexOf(step) + 1))
    .replace('{total}', String(STEPS.length))
    .replace('{name}', t.crm.contacts.phone.import.steps[step]);

const errorOf = (error: unknown): string | null =>
  error === undefined ? null : contactErrorText(error);

const EMPTY: ImportChoices = { mapping: [], rule: 'fill', country: 'SA', tag: '', owner: 'none' };

/** The run's import re-read live (the Realtime map refreshes it), else the last answer. */
const shownJob = (step: ImportStep, live: CrmImport | undefined, last: CrmImport | null) =>
  step === 'run' ? (live ?? last) : last;

/**
 * pick → map → review → run. Nothing is written before the run; the run's report is re-read when
 * contact.import_finished arrives (the Realtime map), never polled.
 */
export function useImportScreen() {
  const access = useContactsAccess();
  const base = useTreeBase();
  const [step, setStep] = useState<ImportStep>('pick');
  const [job, setJob] = useState<CrmImport | null>(null);
  const [choices, setChoices] = useState<ImportChoices | null>(null);
  const [tooBig, setTooBig] = useState(false);
  const upload = useContactsWrite(catalogWrites.upload, (made: CrmImport) => {
    setJob(made);
    setChoices(firstChoices(made));
    setStep('map');
  });
  const preview = useContactsWrite(catalogWrites.preview, (seen: CrmImport) => {
    setJob(seen);
    setStep('review');
  });
  const run = useContactsWrite(catalogWrites.run, () => setStep('run'));
  const id = job?.id ?? '';
  const live = useQuery({ ...crmImportQuery(catalogCalls, id), enabled: step === 'run' });
  const failed = [upload, preview, run].find((m) => m.isError);
  const pick = async () => {
    const file = await csvPicker.pick();
    const fits = file !== null && file.size <= CRM_IMPORT_MAX_BYTES;
    setTooBig(file !== null && !fits);
    if (fits) upload.mutate({ file_name: file.name, data_base64: file.base64 });
  };
  const back = () => backWithin(contactsHref(base));
  const busy = [upload, preview, run].some((m) => m.isPending);
  const actions = {
    setChoices,
    toReview: () => preview.mutate({ id, patch: settingsOf(choices ?? EMPTY) }),
    toMap: () => setStep('map'),
    start: () => run.mutate(id),
    done: back,
  };
  return {
    allowed: access.can('contacts.import'),
    back,
    stepText: stepText(step),
    pick: () => void pick(),
    busy,
    error: tooBig ? t.crm.contacts.common.errors.file_too_large : errorOf(failed?.error),
    parts: importSteps({ step, job: shownJob(step, live.data, job), choices, busy, actions }),
  };
}
