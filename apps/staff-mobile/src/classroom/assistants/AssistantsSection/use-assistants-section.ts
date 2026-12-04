import { useMutation, useQueryClient } from '@tanstack/react-query';
import { usePermissions, pathKey } from '@ab/mobile-kit';
import {
  assignAssistant,
  removeAssistant,
  useAllAssistants,
  useStudentAssistants,
} from '@/classroom/assistants/assistants-api';
import { assistantsView } from './assistants-view';

export function useAssistantsSection(studentId: string) {
  const can = usePermissions();
  const client = useQueryClient();
  const mine = useStudentAssistants(studentId, can('assistants.read'));
  const all = useAllAssistants(can('assistants.write'));
  const refresh = () =>
    client.invalidateQueries({ queryKey: pathKey(`/students/${studentId}/assistants`) });
  const add = useMutation({ mutationFn: assignAssistant, onSuccess: refresh });
  const remove = useMutation({ mutationFn: removeAssistant, onSuccess: refresh });
  const write = can('assistants.write');
  const view = assistantsView(mine, write ? all : null);
  return {
    ...view,
    hidden: !can('assistants.read') || view.hidden,
    onRemove: write ? (profileId: string) => remove.mutate({ studentId, profileId }) : null,
    removing: remove.isPending,
    onAdd: (profileId: string) => add.mutate({ studentId, profileId }),
    failed: add.isError || remove.isError,
  };
}
