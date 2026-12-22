import { useMutation } from '@tanstack/react-query';
import { Share } from 'react-native';
import { t } from '@ab/mobile-kit';
import { summaryLines } from '@/inbox/leads/crm/contacts/ImportScreen/import-summary';
import { invalidRowsCsv } from '@/inbox/leads/crm/contacts/ImportScreen/invalid-rows';
import type { ImportReviewProps } from './ImportReview.types';

const I = t.crm.contacts.phone.import;

/** What will happen as the server counted it, and the invalid rows shared as CSV text. */
export function useImportReview(p: ImportReviewProps) {
  const share = useMutation({
    mutationFn: () => invalidRowsCsv(p.job.id),
    onSuccess: (csv: string) => Share.share({ title: I.invalidFile, message: csv }),
  });
  const invalid = p.job.summary?.invalid ?? 0;
  return {
    lines: summaryLines(p.job.summary),
    invalid: invalid > 0 ? I.shareInvalid.replace('{n}', String(invalid)) : null,
    share: () => share.mutate(),
    sharing: share.isPending,
    shareFailed: share.isError,
  };
}
