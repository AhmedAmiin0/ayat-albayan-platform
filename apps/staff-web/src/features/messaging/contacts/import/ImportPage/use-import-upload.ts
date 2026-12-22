import type { CrmImport } from '@ab/shared';
import { useState } from 'react';
import {
  catalogWrites,
  contactCodeText,
  contactErrorText,
  useCrmWrite,
} from '@/features/messaging/contacts/api';
import { fileProblem, readBase64 } from './import-page.helpers';

interface UploadFlow {
  keep: (imp: CrmImport) => void;
  /** A new file is picked: the errors of the import before it go. */
  onPick: () => void;
  opened: (imp: CrmImport) => void;
}

/** The file step: checked here first (review 3.4), then sent as base64. */
export function useImportUpload(flow: UploadFlow) {
  const upload = useCrmWrite(catalogWrites.upload, { onAnswer: flow.keep });
  const [fileCode, setFileCode] = useState<string | null>(null);
  const send = async (file: File) => {
    const data_base64 = await readBase64(file).catch(() => null);
    if (data_base64 === null) {
      setFileCode('unreadable');
      return;
    }
    flow.opened(await upload.mutateAsync({ file_name: file.name, data_base64 }));
  };
  const onFile = (file: File) => {
    const problem = fileProblem(file);
    upload.reset();
    flow.onPick();
    setFileCode(problem);
    if (problem === null) void send(file).catch(() => undefined);
  };
  return {
    onFile,
    uploading: upload.isPending,
    uploadError: fileCode === null ? contactErrorText(upload.error) : contactCodeText(fileCode),
  };
}
