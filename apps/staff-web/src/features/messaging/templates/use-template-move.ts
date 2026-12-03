import type { TemplateView } from '@ab/shared';
import type { QueryClient } from '@tanstack/react-query';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import type { Notice } from './use-template-actions';
import {
  moveTemplateLine,
  syncFailedText,
  templateErrorText,
  templateLinesQuery,
  templatesQuery,
} from './api';

export const replaceTemplateRow = (queryClient: QueryClient, saved: TemplateView) =>
  queryClient.setQueryData(templatesQuery.queryKey, (old) =>
    old?.map((r) => (r.key === saved.key ? saved : r)),
  );

/** A failed re-sync after a move says why. */
export function useTemplateMove(setNotice: (notice: Notice) => void) {
  const queryClient = useQueryClient();
  const [moving, setMoving] = useState<TemplateView | null>(null);
  const move = useMutation({
    mutationFn: moveTemplateLine,
    onSuccess: async ({ template, sync }) => {
      replaceTemplateRow(queryClient, template);
      if (sync && !sync.ok) setNotice({ message: syncFailedText(sync), tone: 'error' });
      else setNotice({ message: t.templates.moved.replace('{line}', t.enums.waLine[template.line]) });
      // The re-sync may have imported or updated rows, and it is the new number's last sync.
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: templatesQuery.queryKey, exact: true }),
        queryClient.invalidateQueries({ queryKey: templateLinesQuery.queryKey }),
      ]);
    },
    onError: (e: unknown) => setNotice({ message: templateErrorText(e), tone: 'error' }),
    onSettled: () => setMoving(null),
  });
  return { moving, setMoving, move };
}
