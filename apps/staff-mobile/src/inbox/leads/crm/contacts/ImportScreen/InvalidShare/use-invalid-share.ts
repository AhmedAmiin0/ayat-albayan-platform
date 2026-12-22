import { useMutation } from '@tanstack/react-query';
import { Share } from 'react-native';
import { t } from '@ab/mobile-kit';
import type { InvalidShareProps } from './InvalidShare.types';
import { invalidRowsCsv } from './invalid-rows';

const I = t.crm.contacts.phone.import;

/** The server's invalid-rows CSV, handed to the share sheet as text. */
export function useInvalidShare(p: InvalidShareProps) {
  const share = useMutation({
    mutationFn: () => invalidRowsCsv(p.importId),
    onSuccess: (csv: string) => Share.share({ title: I.invalidFile, message: csv }),
  });
  return {
    label: p.count > 0 ? I.shareInvalid.replace('{n}', String(p.count)) : null,
    share: () => share.mutate(),
    sharing: share.isPending,
    failed: share.isError,
  };
}
