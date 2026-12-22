import { apiErrorCode, crmContactsKeys } from '@ab/client-core';
import type { CrmImport } from '@ab/shared';
import { useQueryClient } from '@tanstack/react-query';
import { catalogWrites, contactErrorText, useCrmWrite } from '@/features/messaging/contacts/api';
import type { ImportChoices } from './ImportPage.types';
import type { ImportStep } from './import-step.schemas';
import { settingsOf } from './import-page.helpers';
import { useImportUpload } from './use-import-upload';

interface ImportFlow {
  id: string | null;
  choices: ImportChoices;
  go: (step: ImportStep) => void;
  setId: (id: string | undefined) => void;
}

/**
 * Upload, preview, run and resume; each answer is the import read, kept in the cache before the
 * write's re-read. A 409 import_started means the run began elsewhere: no error, the import is
 * read again and shows the run. A new file or a step back starts without the old errors.
 */
export function useImportActions(flow: ImportFlow) {
  const client = useQueryClient();
  const keep = (imp: CrmImport) => client.setQueryData(crmContactsKeys.import(imp.id), imp);
  const preview = useCrmWrite(catalogWrites.preview, { onAnswer: keep });
  const run = useCrmWrite(catalogWrites.run, { onAnswer: keep });
  const id = flow.id ?? '';
  const clear = () => {
    preview.reset();
    run.reset();
  };
  const file = useImportUpload({
    keep,
    onPick: clear,
    opened: (imp) => {
      flow.go('map');
      flow.setId(imp.id);
    },
  });
  const started = (error: unknown) => {
    if (apiErrorCode(error) !== 'import_started') return;
    clear();
    void client.invalidateQueries({ queryKey: crmContactsKeys.import(id) });
  };
  const toReview = async () => {
    await preview.mutateAsync({ id, patch: settingsOf(flow.choices) });
    flow.go('review');
  };
  const start = async () => {
    await preview.mutateAsync({ id, patch: settingsOf(flow.choices) });
    await run.mutateAsync(id);
  };
  return {
    onFile: file.onFile,
    uploadError: file.uploadError,
    toReview: () => void toReview().catch(started),
    start: () => void start().catch(started),
    resume: () => void run.mutateAsync(id).catch(started),
    toUpload: () => {
      clear();
      flow.setId(undefined);
    },
    toMap: () => {
      clear();
      flow.go('map');
    },
    busy: file.uploading || [preview, run].some((w) => w.isPending),
    error: contactErrorText([preview, run].find((w) => w.isError)?.error ?? null),
    runError: contactErrorText(run.error),
  };
}
