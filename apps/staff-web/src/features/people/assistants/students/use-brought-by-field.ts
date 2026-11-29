import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { usePermissions } from '@ab/web-kit';
import {
  ASSISTANTS_KEY,
  assistantsQuery,
  broughtByQuery,
  setBroughtBy,
} from '@/features/people/assistants/api';
import { broughtAtOf } from './brought-at';
import { broughtPick } from './brought-pick';

export function useBroughtByField(studentId: string) {
  const { can } = usePermissions();
  const current = useQuery({ ...broughtByQuery(studentId), enabled: can('assistantpay.read') });
  const assistants = useQuery({ ...assistantsQuery, enabled: can('assistantpay.write') });
  const queryClient = useQueryClient();
  const [pick, setPick] = useState<string | null>(null);
  const [day, setDay] = useState('');
  const [saved, setSaved] = useState(false);
  const save = useMutation({
    mutationFn: setBroughtBy,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ASSISTANTS_KEY });
      setPick(null);
      setSaved(true);
    },
  });
  const data = can('assistantpay.read') ? current.data : undefined;
  const { value, changed } = broughtPick(data?.assistant ?? null, pick, day);
  const submit = () => {
    setSaved(false);
    save.mutate({
      studentIds: [studentId],
      assistantId: value || null,
      ...broughtAtOf(value ? day : ''),
    });
  };
  const options = assistants.data ?? [];
  const canWrite = can('assistantpay.write');
  return { data, value, changed, setPick, day, setDay, saved, save, submit, options, canWrite };
}
