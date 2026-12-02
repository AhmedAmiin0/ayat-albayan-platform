import { useMutation, useQuery } from '@tanstack/react-query';
import {
  LanguageSwitch,
  Cartouche,
  FormAlert,
  Logo,
  t,
  classroomErrorText,
  useNow,
} from '@ab/web-kit';
import { ClassroomRoom } from '@ab/web-kit/room';
import { joinByStudentLink, studentLinkView } from '@/features/teaching/classroom/api/meetings-api';
import type { RoomClient } from '@ab/web-kit';
import { StudentLessonPanel } from './StudentLessonPanel';
import { classroomKeys } from '@/features/teaching/classroom/api/classroom.keys';

const REFRESH_MS = 30_000;

interface LinkBodyProps {
  data: Awaited<ReturnType<typeof studentLinkView>> | undefined;
  now: Date;
  pending: boolean;
  error: unknown;
  onJoin: (name: string) => void;
}

/** The student's greeting, then their lesson, or a note that none is coming. */
function LinkBody({ data, now, pending, error, onJoin }: LinkBodyProps) {
  if (!data) return null;
  return (
    <>
      <Cartouche>{t.studentLink.page.greeting.replace('{name}', data.first_name)}</Cartouche>
      {data.lesson ? (
        <StudentLessonPanel
          lesson={data.lesson}
          firstName={data.first_name}
          now={now}
          pending={pending}
          error={error}
          onJoin={onJoin}
        />
      ) : (
        <p className="text-body text-ink-2">{t.studentLink.page.none}</p>
      )}
    </>
  );
}

/** No login or shell; join enables only while the room is open, re-read every 30 seconds. */
export function StudentLinkPage({ token, make }: { token: string; make?: () => RoomClient }) {
  const now = useNow(REFRESH_MS);
  const view = useQuery({
    queryKey: classroomKeys.studentLink(token),
    queryFn: () => studentLinkView(token),
    refetchInterval: REFRESH_MS,
    retry: false,
  });
  const join = useMutation({ mutationFn: joinByStudentLink });

  if (join.data)
    return <ClassroomRoom join={join.data} {...(make && { make })} onRejoin={() => join.reset()} />;
  return (
    <main className="min-h-dvh bg-page px-4 py-6 sm:py-10">
      <div className="mx-auto grid w-full max-w-[520px] gap-5">
        <div className="flex items-center justify-between gap-3">
          <Logo />
          <LanguageSwitch />
        </div>
        {view.isPending && <p className="text-ink-3">{t.common.loading}</p>}
        {view.isError && <FormAlert>{classroomErrorText(view.error)}</FormAlert>}
        <LinkBody
          data={view.data}
          now={now}
          pending={join.isPending}
          error={join.error}
          onJoin={(name) => join.mutate({ token, ...(name && { name }) })}
        />
      </div>
    </main>
  );
}
