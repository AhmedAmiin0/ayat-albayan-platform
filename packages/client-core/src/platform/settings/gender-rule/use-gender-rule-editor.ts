import { genderRuleRoutes } from '@ab/settings';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { genderRuleKeys } from './gender-rule.query-options';
import type { GenderRuleEdit, GenderRuleEditor } from './gender-rule.types';

/** The editor of the rule: the stricter answer is saved at once, the looser one asked once more. */
export function useGenderRuleEditor({ call, view, onSaved }: GenderRuleEdit): GenderRuleEditor {
  const client = useQueryClient();
  const [picked, setPicked] = useState<boolean | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const chosen = picked ?? view.on;
  const canSave = chosen !== view.on;
  const save = useMutation({
    mutationFn: (confirmed: boolean) =>
      call({ route: genderRuleRoutes.save, body: { on: chosen, seen: view.on, confirmed } }),
    onSuccess: (now) => {
      client.setQueryData(genderRuleKeys.of({}), now);
      // Every list of teachers and the students' page hang on the rule.
      void client.invalidateQueries();
      onSaved(now);
    },
    onError: () => client.invalidateQueries({ queryKey: genderRuleKeys.all }),
    onSettled: () => setIsAsking(false),
  });
  const pick = (on: boolean | null) => {
    setPicked(on);
    save.reset();
  };
  const send = () => (chosen ? save.mutate(false) : setIsAsking(true));
  return {
    chosen,
    choose: pick,
    canSave,
    isSaving: save.isPending,
    isAsking,
    error: save.error,
    submit: () => (canSave ? send() : undefined),
    confirm: () => save.mutate(true),
    // A save on its way cannot be taken back, so the question stays until it is answered.
    stopAsking: () => (save.isPending ? undefined : setIsAsking(false)),
    reset: () => pick(null),
  };
}
