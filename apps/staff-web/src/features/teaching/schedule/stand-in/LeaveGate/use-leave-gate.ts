import { useQuery } from '@tanstack/react-query';
import { publicConfigQuery, usePermissions } from '@ab/web-kit';
import { useMayDecide } from '@/features/people/teachers';

export function useLeaveGate() {
  const { loaded } = usePermissions();
  const settings = useQuery(publicConfigQuery);
  return { open: useMayDecide(), waiting: !loaded || settings.isPending };
}
