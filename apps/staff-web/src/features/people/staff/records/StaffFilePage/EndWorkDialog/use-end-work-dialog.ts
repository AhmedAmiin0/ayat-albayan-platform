import { mappedRouteForm } from '@ab/client-core';
import { staffEndingRoutes } from '@ab/shared';
import { useId } from 'react';
import { t, useAppForm } from '@ab/web-kit';
import { staffWrites, useHrWrite } from '@/features/people/staff/api';
import { endedText } from '@/features/people/staff/records/StaffFilePage/EndedNote';
import { useKnownVersion } from '@/features/people/staff/records/StaffFilePage/use-known-version';
import { bodyOf, EMPTY, endIssues } from './end-work.helpers';
import type { EndValues, EndWorkDialogProps } from './EndWorkDialog.types';

/** On the version it was opened on: a refusal reads the file again, and the next try holds. */
export function useEndWorkDialog({ person, onClose }: EndWorkDialogProps) {
  const end = useHrWrite(staffWrites.end);
  const { known, moveOn } = useKnownVersion(person);
  const form = useAppForm(
    mappedRouteForm({
      route: staffEndingRoutes.end,
      defaultValues: EMPTY,
      check: endIssues,
      toBody: (v: EndValues) => bodyOf(v, known),
      send: async (body) => {
        await end.mutateAsync({ id: person.id, body }, { onError: moveOn });
        onClose();
      },
    }),
  );
  return {
    form,
    kindName: useId(),
    title: t.hr.file.ending.title.replace('{name}', person.name),
    /** No link is followed meanwhile either: it would close the dialog before a refusal is said. */
    busy: end.isPending,
    /** What somebody else wrote while the form was open; the own end is not theirs. */
    theirEnd: end.isPending ? null : endedText(person),
  };
}
