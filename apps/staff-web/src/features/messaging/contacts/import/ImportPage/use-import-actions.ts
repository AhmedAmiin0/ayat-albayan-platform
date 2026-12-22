import { apiErrorCode, crmContactsKeys } from '@ab/client-core';
import type { CrmImport } from '@ab/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  catalogWrites,
  contactCodeText,
  contactErrorText,
  useCrmWrite,
} from '@/features/messaging/contacts/api';
import type { ImportChoices } from './ImportPage.types';
import type { ImportStep } from './import-step.schemas';
import { fileProblem, readBase64, settingsOf } from './import-page.helpers';

interface ImportFlow {
  id: string | null;
  choices: ImportChoices;
  go: (step: ImportStep) => void;
  setId: (id: string | undefined) => void;
}

/**
 * Upload, preview, run and resume; each answer is the import read, kept in the cache. A 409
 * import_started means the run began elsewhere: the import is read again and shows the run.
 */
export function useImportActions(flow: ImportFlow) {
  const client = useQueryClient();
  const upload = useCrmWrite(catalogWrites.upload);
  const preview = useCrmWrite(catalogWrites.preview);
  const run = useCrmWrite(catalogWrites.run);
  const [fileCode, setFileCode] = useState<string | null>(null);
  const id = flow.id ?? '';
  const keep = (imp: CrmImport) => client.setQueryData(crmContactsKeys.import(imp.id), imp);
  const started = (error: unknown) => {
    if (apiErrorCode(error) !== 'import_started') return;
    void client.invalidateQueries({ queryKey: crmContactsKeys.import(id) });
  };
  const send = async (file: File) => {
    const data_base64 = await readBase64(file).catch(() => null);
    if (data_base64 === null) {
      setFileCode('unreadable');
      return;
    }
    const imp = await upload.mutateAsync({ file_name: file.name, data_base64 });
    keep(imp);
    flow.go('map');
    flow.setId(imp.id);
  };
  const onFile = (file: File) => {
    const problem = fileProblem(file);
    upload.reset();
    setFileCode(problem);
    if (problem === null) void send(file).catch(() => undefined);
  };
  const toReview = async () => {
    keep(await preview.mutateAsync({ id, patch: settingsOf(flow.choices) }));
    flow.go('review');
  };
  const start = async () => {
    await preview.mutateAsync({ id, patch: settingsOf(flow.choices) });
    keep(await run.mutateAsync(id));
  };
  const resume = async () => keep(await run.mutateAsync(id));
  const failed = [preview, run].find((w) => w.isError)?.error ?? null;
  return {
    onFile,
    toReview: () => void toReview().catch(started),
    start: () => void start().catch(started),
    resume: () => void resume().catch(started),
    busy: [upload, preview, run].some((w) => w.isPending),
    uploadError: fileCode === null ? contactErrorText(upload.error) : contactCodeText(fileCode),
    error: contactErrorText(failed),
  };
}
