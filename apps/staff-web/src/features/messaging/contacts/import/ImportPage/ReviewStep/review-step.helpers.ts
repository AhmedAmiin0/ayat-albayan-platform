import { t } from '@ab/web-kit';
import type { ReviewStepProps } from './ReviewStep.types';

const S = t.crm.contacts.web.import;
const B = t.crm.contacts.web.bulk;

/**
 * The preview's counts, one tag for everyone (picked, or typed and made by the run: choosing one
 * clears the other), the owner.
 */
export function reviewView(props: ReviewStepProps) {
  const { imp, tags, people, me, onChange } = props;
  const self = me === null ? [] : [{ value: me, label: B.me }];
  return {
    summary: imp.summary,
    existingLabel: S.existingRule[props.choices.rule],
    invalid: imp.summary?.invalid ?? 0,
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
    setTag: (tagId: string) => onChange({ tagId, newTag: '' }),
    setNewTag: (newTag: string) => onChange({ newTag, tagId: '' }),
    setOwner: (owner: string) => onChange({ owner }),
  };
}
