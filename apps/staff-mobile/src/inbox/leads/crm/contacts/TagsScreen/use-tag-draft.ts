import type { CrmTag } from '@ab/shared';
import { useState } from 'react';

/** One tag form's name and tone: the new tag's, or the one being renamed in the sheet. */
export function useTagDraft() {
  const [name, setName] = useState('');
  const [tone, setTone] = useState(0);
  return {
    name,
    setName,
    tone,
    setTone,
    reset: () => {
      setName('');
      setTone(0);
    },
    load: (tag: CrmTag) => {
      setName(tag.name);
      setTone(tag.color);
    },
  };
}
