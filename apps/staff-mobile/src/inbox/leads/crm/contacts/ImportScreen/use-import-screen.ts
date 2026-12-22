import type { CrmImport } from '@ab/shared';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { catalogWrites } from '@/inbox/leads/crm/contacts/contacts-api';
import { lastWriteError } from '@/inbox/leads/crm/contacts/contact-errors';
import { useCatalogScreen } from '@/inbox/leads/crm/contacts/use-catalog-screen';
import { useContactsWrite } from '@/inbox/leads/crm/contacts/use-contacts-write';
import { firstChoices, settingsOf } from './import-settings';
import { importSteps } from './import-steps';
import type { ImportChoices, ImportStep } from './ImportScreen.types';
import { useImportFile } from './use-import-file';
import { startedElsewhere, useImportRun } from './use-import-run';

const STEPS = ['pick', 'map', 'review', 'run'] as const;

const EMPTY: ImportChoices = {
  mapping: [],
  rule: 'fill',
  country: 'SA',
  tag: '',
  newTag: '',
  owner: 'none',
};

/** «Step 2 of 4: …» in words. */
const stepText = (step: ImportStep): string =>
  t.crm.contacts.phone.import.stepOf
    .replace('{n}', String(STEPS.indexOf(step) + 1))
    .replace('{total}', String(STEPS.length))
    .replace('{name}', t.crm.contacts.phone.import.steps[step]);

interface Shown {
  step: ImportStep;
  at: ImportStep;
  live: CrmImport | undefined;
  job: CrmImport | null;
}

/** The run's live read, else the last answer; earlier steps show the last answer. */
const jobShown = ({ at, live, job }: Shown): CrmImport | null =>
  (at === 'run' ? live : undefined) ?? job;

/** A 409 import_started is no error: the screen shows that run instead. */
const shownError = (s: Shown, failure: string | null): string | null =>
  s.at === s.step ? failure : null;

/**
 * pick → map → review → run. Nothing is written before the run; the run's report is re-read when
 * contact.import_finished arrives and whenever the screen comes back, never polled.
 */
export function useImportScreen() {
  const { access, back } = useCatalogScreen();
  const [step, setStep] = useState<ImportStep>('pick');
  const [job, setJob] = useState<CrmImport | null>(null);
  const [choices, setChoices] = useState<ImportChoices | null>(null);
  const land = (next: ImportStep) => (seen: CrmImport) => {
    setJob(seen);
    setStep(next);
  };
  const file = useImportFile((made: CrmImport) => {
    setChoices(firstChoices(made));
    land('map')(made);
  });
  const preview = useContactsWrite(catalogWrites.preview, land('review'));
  const run = useContactsWrite(catalogWrites.run, land('run'));
  const at = startedElsewhere(preview.error) ? 'run' : step;
  const id = job?.id ?? '';
  const shown: Shown = { step, at, live: useImportRun(id, at === 'run').data, job };
  const writes = [file.upload, preview, run];
  const busy = writes.some((m) => m.isPending);
  const actions = {
    setChoices,
    toReview: () => preview.mutate({ id, patch: settingsOf(choices ?? EMPTY) }),
    toPick: () => setStep('pick'),
    toMap: () => setStep('map'),
    start: () => run.mutate(id),
    done: back,
  };
  return {
    allowed: access.can('contacts.import'),
    back,
    stepText: stepText(at),
    pick: file.pick,
    busy,
    error: file.problem ?? shownError(shown, lastWriteError(writes)),
    parts: importSteps({ step: at, job: jobShown(shown), choices, busy, actions }),
  };
}
