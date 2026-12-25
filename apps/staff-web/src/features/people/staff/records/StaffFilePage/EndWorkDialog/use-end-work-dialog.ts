import { mappedRouteForm } from '@ab/client-core';
import { staffEndingRoutes } from '@ab/shared';
import { useId } from 'react';
import { t, useAppForm } from '@ab/web-kit';
import { staffWrites, useHrWrite } from '@/features/people/staff/api';
import { endedText } from '@/features/people/staff/records/StaffFilePage/EndedNote';
import { bodyOf, EMPTY, endIssues } from './end-work.helpers';
import type { EndValues, EndWorkDialogProps } from './EndWorkDialog.types';

/** On the version the page shows: after a refusal the file is read again and the next try holds. */
export function useEndWorkDialog({ person, onClose }: EndWorkDialogProps) {
  const end = useHrWrite(staffWrites.end);
  const form = useAppForm(
    mappedRouteForm({
      route: staffEndingRoutes.end,
      defaultValues: EMPTY,
      check: endIssues,
      toBody: (v: EndValues) => bodyOf(v, person.version),
      send: async (body) => {
        await end.mutateAsync({ id: person.id, body });
        onClose();
      },
    }),
  );
  return {
    form,
    kindName: useId(),
    title: t.hr.file.ending.title.replace('{name}', person.name),
    /** What somebody else wrote while the form was open; the own end is not theirs. */
    theirEnd: end.isPending ? null : endedText(person),
  };
}
