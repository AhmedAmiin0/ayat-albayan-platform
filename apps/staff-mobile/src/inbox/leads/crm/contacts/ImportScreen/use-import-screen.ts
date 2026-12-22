import type { CrmImport } from '@ab/shared';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { catalogWrites } from '@/inbox/leads/crm/contacts/contacts-api';
import { lastWriteError } from '@/inbox/leads/crm/contacts/contact-errors';
import { useCatalogScreen } from '@/inbox/leads/crm/contacts/use-catalog-screen';
import { useContactsWrite } from '@/inbox/leads/crm/contacts/use-contacts-write';
import { firstChoices, settingsOf } from './import-settings';
import { importSteps, stepOf } from './import-steps';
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

/** A 409 import_started is no error: the import is read again and shows that run. */
const shownError = (error: unknown, failure: string | null): string | null =>
  startedElsewhere(error) ? null : failure;

/**
 * The run step shows an error only while the import failed: a lost answer of POST run stands
 * beside an import that runs or has finished, which the re-read shows.
 */
const quietRun = (step: ImportStep, job: CrmImport | null): boolean =>
  step === 'run' && job?.status !== 'failed';

/** Each import (a new upload, or one opened again from the route) starts from its guesses. */
function useImportChoices(job: CrmImport | null) {
  const [choices, setChoices] = useState<ImportChoices | null>(null);
  const [seeded, setSeeded] = useState<string | null>(null);
  if (job !== null && job.id !== seeded) {
    setSeeded(job.id);
    setChoices(firstChoices(job));
  }
  return { choices, setChoices };
}

/**
 * pick → map → review → run, the import's id in the route. Nothing is written before the run;
 * the run's report is re-read when contact.import_finished arrives and whenever the screen
 * comes back, never polled.
 */
export function useImportScreen() {
  const { access, back } = useCatalogScreen();
  const allowed = access.can('contacts.import');
  const imp = useImportRun(allowed);
  const [chosen, setChosen] = useState<ImportStep>('map');
  const { choices, setChoices } = useImportChoices(imp.job);
  const land = (next: ImportStep) => (seen: CrmImport) => {
    imp.keep(seen);
    setChosen(next);
  };
  const file = useImportFile((made: CrmImport) => {
    land('map')(made);
    imp.open(made.id);
  });
  const preview = useContactsWrite(catalogWrites.preview, land('review'));
  const run = useContactsWrite(catalogWrites.run, land('run'));
  const id = imp.id ?? '';
  const step = stepOf({ job: imp.job, open: imp.id !== null, chosen });
  const writes = [file.upload, preview, run];
  const busy = writes.some((m) => m.isPending);
  const failed = { onError: imp.refresh };
  const actions = {
    setChoices,
    toReview: () => preview.mutate({ id, patch: settingsOf(choices ?? EMPTY) }, failed),
    toPick: () => imp.open(undefined),
    toMap: () => setChosen('map'),
    start: () => run.mutate(id, failed),
    done: back,
  };
  const lastError = [preview, run].find((m) => m.isError)?.error;
  return {
    allowed,
    back,
    stepText: stepText(step),
    pick: file.pick,
    busy,
    error: quietRun(step, imp.job)
      ? null
      : (file.problem ?? shownError(lastError, lastWriteError(writes))),
    parts: importSteps({ step, job: imp.job, choices, busy, actions }),
  };
}
