import { crmContactsKeys } from '@ab/client-core';
import type { CrmImport } from '@ab/shared';
import { useQueryClient } from '@tanstack/react-query';
import { catalogWrites, useCrmWrite } from '@/features/messaging/contacts/api';
import type { ImportChoices } from './ImportPage.types';
import type { ImportStep } from './import-step.schemas';
import { readBase64, settingsOf } from './import-page.helpers';

interface ImportFlow {
  id: string | null;
  choices: ImportChoices;
  seed: (imp: CrmImport) => void;
  go: (step: ImportStep) => void;
  setId: (id: string) => void;
}

/** Upload, preview and run; each answer is the import read, kept in the cache. */
export function useImportActions(flow: ImportFlow) {
  const client = useQueryClient();
  const upload = useCrmWrite(catalogWrites.upload);
  const preview = useCrmWrite(catalogWrites.preview);
  const run = useCrmWrite(catalogWrites.run);
  const addTag = useCrmWrite(catalogWrites.addTag);
  const id = flow.id ?? '';
  const keep = (imp: CrmImport) => client.setQueryData(crmContactsKeys.import(imp.id), imp);
  const tagFor = async (c: ImportChoices) => {
    const name = c.newTag.trim();
    if (name === '') return c.tagId === '' ? null : c.tagId;
    return (await addTag.mutateAsync({ name, color: 0 })).id;
  };
  const onFile = async (file: File) => {
    const data_base64 = await readBase64(file);
    const imp = await upload.mutateAsync({ file_name: file.name, data_base64 });
    keep(imp);
    flow.setId(imp.id);
    flow.seed(imp);
    flow.go('map');
  };
  const toReview = async () => {
    keep(await preview.mutateAsync({ id, patch: settingsOf(flow.choices, null) }));
    flow.go('review');
  };
  const start = async () => {
    const tagId = await tagFor(flow.choices);
    await preview.mutateAsync({ id, patch: settingsOf(flow.choices, tagId) });
    keep(await run.mutateAsync(id));
    flow.go('run');
  };
  const writes = [upload, preview, run, addTag];
  return {
    onFile: (file: File) => void onFile(file).catch(() => undefined),
    toReview: () => void toReview().catch(() => undefined),
    start: () => void start().catch(() => undefined),
    busy: writes.some((w) => w.isPending),
    uploadError: upload.error,
    error: [preview, run, addTag].find((w) => w.isError)?.error ?? null,
  };
}
