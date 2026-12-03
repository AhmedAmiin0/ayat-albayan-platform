import { useQuery } from '@tanstack/react-query';
import { Cartouche, ListSkeleton, PageHead, t } from '@ab/web-kit';
import { teacherMeQuery } from '@/features/teaching/teacher/api';
import { LoadRetry } from '@/features/teaching/teacher/LoadRetry';
import { TeacherAvailability, type AvailabilityTab } from './TeacherAvailability';

interface Props {
  tab: AvailabilityTab;
  onTab: (tab: AvailabilityTab) => void;
}

export function TeacherAvailabilityPage({ tab, onTab }: Props) {
  const me = useQuery(teacherMeQuery);
  const body = me.data ? (
    <TeacherAvailability me={me.data} tab={tab} onTab={onTab} />
  ) : (
    <ListSkeleton />
  );
  return (
    <>
      <PageHead>
        <Cartouche>{t.availability.mineTitle}</Cartouche>
      </PageHead>
      {me.isError && !me.data ? <LoadRetry onRetry={me.refetch} /> : body}
    </>
  );
}
