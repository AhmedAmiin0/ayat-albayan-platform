import { useMutation } from '@tanstack/react-query';
import { t } from '@ab/web-kit';
import { downloadInvalidRows } from '@/features/messaging/contacts/api';
import type { ReviewStepProps } from './ReviewStep.types';

const S = t.crm.contacts.web.import;
const B = t.crm.contacts.web.bulk;

/** The preview's counts, the invalid rows' download, a tag for everyone and the owner. */
export function useReviewStep(props: ReviewStepProps) {
  const { imp, tags, people, me, onChange } = props;
  const download = useMutation({ mutationFn: () => downloadInvalidRows(imp.id) });
  const invalid = imp.summary?.invalid ?? 0;
  const self = me === null ? [] : [{ value: me, label: B.me }];
  return {
    summary: imp.summary,
    failed: props.error !== null,
    invalid: invalid > 0,
    downloadLabel: S.download.replace('{n}', String(invalid)),
    download: () => download.mutate(),
    downloading: download.isPending,
    downloadFailed: download.isError,
    tagOptions: [
      { value: '', label: S.noTag },
      ...tags.map((tag) => ({ value: tag.id, label: tag.name })),
    ],
    ownerOptions: [
      { value: 'none', label: S.ownerNone },
      { value: 'auto', label: S.ownerAuto },
      ...self,
      ...people.filter((p) => p.id !== me).map((p) => ({ value: p.id, label: p.name })),
    ],
    setTag: (tagId: string) => onChange({ tagId }),
    setNewTag: (newTag: string) => onChange({ newTag }),
    setOwner: (owner: string) => onChange({ owner }),
  };
}
