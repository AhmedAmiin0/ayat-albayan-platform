import { mappedRouteForm } from '@ab/client-core';
import { staffPaperRoutes } from '@ab/shared';
import { t, useAppForm } from '@ab/web-kit';
import { paperWritesOf, useHrWrite } from '@/features/people/staff/api';
import { textOf } from '@/features/people/staff/records/person-fields';
import { paperInText } from '@/features/people/staff/records/PapersCard/paper-text';
import {
  olderPapers,
  suggestedOlder,
} from '@/features/people/staff/records/PapersCard/ReplacesField';
import type { AcceptDialogProps } from './AcceptDialog.types';

/** The day is always sent, also an emptied one: the office has read the paper. */
export function useAcceptDialog({ personId, list, paper, onClose }: AcceptDialogProps) {
  const accept = useHrWrite(paperWritesOf(personId).accept);
  const older = olderPapers(list, paper.kind.id);
  const form = useAppForm(
    mappedRouteForm({
      route: staffPaperRoutes.accept,
      defaultValues: { valid_until: paper.valid_until ?? '', replaces: suggestedOlder(older) },
      toBody: (v) => ({ valid_until: textOf(v.valid_until), replaces: textOf(v.replaces) }),
      send: async (body) => {
        await accept.mutateAsync({ paperId: paper.id, body });
        onClose();
      },
    }),
  );
  return {
    form,
    older,
    title: t.hr.file.papers.accept.title.replace('{name}', paperInText(paper)),
  };
}
