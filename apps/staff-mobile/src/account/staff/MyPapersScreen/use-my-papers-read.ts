import { myPapersQuery } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { call, usePullRefresh } from '@ab/mobile-kit';
import { useStaffFileOn } from '@/account/staff/use-staff-file-on';
import { publicConfigQuery } from '@/core/lib/query/public-config';
import { readStateOf } from '@/core/lib/query/read-state';

/** «Off» is said only once the settings answered: a notice can open the screen before that. */
export function useMyPapersRead() {
  const on = useStaffFileOn();
  const settings = useQuery(publicConfigQuery);
  const papers = useQuery({ ...myPapersQuery(call), enabled: on });
  const isAnswered = settings.data !== undefined;
  const read = isAnswered ? papers : settings;
  return {
    state: readStateOf(on || !isAnswered, read),
    data: papers.data,
    pull: usePullRefresh(read.refetch),
    retry: () => void read.refetch(),
  };
}
