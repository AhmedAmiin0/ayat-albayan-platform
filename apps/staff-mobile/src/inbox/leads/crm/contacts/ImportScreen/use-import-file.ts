import type { CrmImport } from '@ab/shared';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { catalogWrites } from '@/inbox/leads/crm/contacts/contacts-api';
import { useContactsWrite } from '@/inbox/leads/crm/contacts/use-contacts-write';
import { fileProblem } from './import-file';
import { csvPicker, type PickedCsv } from './picker';

const UNREADABLE = t.crm.contacts.common.errors.unreadable;

/**
 * Step 1: the picked file is checked as the server would (ending, empty, size) before it is sent;
 * one that cannot be read says so. A new pick clears the last word.
 */
export function useImportFile(onMade: (made: CrmImport) => void) {
  const [problem, setProblem] = useState<string | null>(null);
  const upload = useContactsWrite(catalogWrites.upload, onMade);
  const send = (file: PickedCsv | null) => {
    const refused = file === null ? null : fileProblem(file);
    setProblem(refused);
    if (file !== null && refused === null)
      upload.mutate({ file_name: file.name, data_base64: file.base64 });
  };
  return {
    upload,
    problem,
    pick: () => {
      upload.reset();
      void csvPicker.pick().then(send, () => setProblem(UNREADABLE));
    },
  };
}
