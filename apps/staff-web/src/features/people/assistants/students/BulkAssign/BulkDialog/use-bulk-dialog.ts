import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { counted } from '@ab/core';
import { t } from '@ab/web-kit';
import { ASSISTANTS_KEY, assistantsQuery, setBroughtBy } from '@/features/people/assistants/api';
import { bulkPayload, choiceKind } from './bulk-choice';
import type { BulkDialogProps, ChoiceKind } from './BulkDialog.types';

const B = t.assistants.brought;

export function useBulkDialog({ ids, onDone }: BulkDialogProps) {
  const formId = useId();
  const queryClient = useQueryClient();
  const assistants = useQuery(assistantsQuery);
  const [choice, setChoice] = useState('');
  const [day, setDay] = useState('');
  const [confirming, setConfirming] = useState(false);
  const save = useMutation({
    mutationFn: setBroughtBy,
    onSuccess: async (r) => {
      await queryClient.invalidateQueries({ queryKey: ASSISTANTS_KEY });
      onDone(B.bulkDone.replace('{count}', String(r.changed)));
    },
  });
  const kind = choiceKind(choice);
  const apply = () => save.mutate(bulkPayload({ ids, choice, day }));
  const onSubmitKind: Readonly<Record<ChoiceKind, () => void>> = {
    none: () => undefined,
    remove: () => setConfirming(true),
    assign: apply,
  };
  const onSubmit = (e: { preventDefault: () => void }) => {
    e.preventDefault();
    onSubmitKind[kind]();
  };
  return {
    formId,
    assistants: assistants.data ?? [],
    choice,
    setChoice,
    day,
    setDay,
    kind,
    save,
    onSubmit,
    title: B.bulkTitle.replace('{count}', String(ids.length)),
    apply,
    confirming,
    stopConfirming: () => setConfirming(false),
    removeBody: counted(B.removeBody, ids.length),
  };
}
