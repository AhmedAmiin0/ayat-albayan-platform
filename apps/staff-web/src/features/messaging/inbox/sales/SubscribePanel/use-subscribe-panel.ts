import type { StudentLabel } from '@ab/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import { threadKeys } from '@/features/messaging/inbox/api/keys';
import { leadKeys } from '@/features/sales/keys';
import type { SubscribePanelProps } from './SubscribePanel.types';

export function useSubscribePanel({ people }: SubscribePanelProps) {
  const queryClient = useQueryClient();
  const [picked, setPicked] = useState<StudentLabel | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const saved = async () => {
    setPicked(null);
    setToast(t.subscriptions.saved);
    // The family's lead may have just become subscribed (R-LEAD-01), so threads and leads refresh.
    for (const queryKey of [threadKeys.all, leadKeys.all])
      await queryClient.invalidateQueries({ queryKey });
  };
  return {
    students: people.students,
    empty: people.students.length === 0,
    picked,
    setPicked,
    close: () => setPicked(null),
    onSaved: () => void saved(),
    toast,
    dismissToast: () => setToast(null),
  };
}
