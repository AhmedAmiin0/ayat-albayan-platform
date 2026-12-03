import type { TemplateView } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { ToastProps } from '@ab/web-kit';
import { t } from '@ab/web-kit';
import { setStarter, submitTemplate, templateErrorText, templatesQuery } from './api';
import { replaceTemplateRow, useTemplateMove } from './use-template-move';

/** The one toast of the template section. */
export type Notice = Pick<ToastProps, 'message' | 'tone'>;

/** Every outcome is one toast. */
export function useTemplateActions() {
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState<Notice | null>(null);
  const [submitting, setSubmitting] = useState<TemplateView | null>(null);
  const moves = useTemplateMove(setNotice);
  const fail = (e: unknown) => setNotice({ message: templateErrorText(e), tone: 'error' });

  const submit = useMutation({
    mutationFn: submitTemplate,
    onSuccess: async () => {
      setNotice({ message: t.templates.submitted });
      await queryClient.invalidateQueries({ queryKey: templatesQuery.queryKey, exact: true });
    },
    onError: fail,
    onSettled: () => setSubmitting(null),
  });
  const starter = useMutation({
    mutationFn: setStarter,
    onSuccess: (saved) => {
      replaceTemplateRow(queryClient, saved);
      setNotice({ message: saved.sales_starter ? t.templates.starterOn : t.templates.starterOff });
    },
    onError: fail,
  });

  return {
    ...moves,
    notice,
    setNotice,
    submitting,
    setSubmitting,
    submit,
    toggleStarter: starter.mutate,
    savingStarter: starter.isPending ? starter.variables.key : null,
  };
}
