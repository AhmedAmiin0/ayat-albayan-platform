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
import { LinkRoom } from '@/features/teaching/classroom/video-switch';
import { joinByStudentLink, studentLinkView } from '@/features/teaching/classroom/api/meetings-api';
import type { StudentLinkJoin } from '@ab/client-core';
import type { RoomClient } from '@ab/web-kit';
import { MovingRoom, useWarmRoomEngine } from '@ab/web-kit/room';
import { keepGuestName, keptGuestName } from '@/features/teaching/classroom/join/guest-name';
import { StudentLessonPanel } from './StudentLessonPanel';
import { classroomKeys } from '@/features/teaching/classroom/api/classroom.keys';

const REFRESH_MS = 30_000;

interface Ask {
  input: StudentLinkJoin;
  /** Follows a room that moved to another call engine. */
  moved: boolean;
}

/** No login or shell; join enables only while the room is open, re-read every 30 seconds. */
export function StudentLinkPage({ token, make }: { token: string; make?: () => RoomClient }) {
  useWarmRoomEngine();
  const now = useNow(REFRESH_MS);
  const view = useQuery({
    queryKey: classroomKeys.studentLink(token),
    queryFn: () => studentLinkView(token),
    refetchInterval: REFRESH_MS,
    retry: false,
  });
  const join = useMutation({ mutationFn: ({ input }: Ask) => joinByStudentLink(input) });
  const enter = (name: string) => {
    keepGuestName({ linkToken: token, name });
    join.mutate({ input: { token, ...(name && { name }) }, moved: false });
  };

  if (join.data) {
    const { data: room, variables } = join;
    const again = () => join.mutate({ ...variables, moved: true });
    return <LinkRoom join={room} make={make} onRejoin={() => join.reset()} onMoved={again} />;
  }
  if (join.isPending && join.variables.moved) return <MovingRoom />;
  const data = view.data;
  return (
    <main className="min-h-dvh bg-page px-4 py-6 sm:py-10">
      <div className="mx-auto grid w-full max-w-[520px] gap-5">
        <div className="flex items-center justify-between gap-3">
          <Logo />
          <LanguageSwitch />
        </div>
        {view.isPending && <p className="text-ink-3">{t.common.loading}</p>}
        {view.isError && <FormAlert>{classroomErrorText(view.error)}</FormAlert>}
        {data && (
          <Cartouche>{t.studentLink.page.greeting.replace('{name}', data.first_name)}</Cartouche>
        )}
        {data && !data.lesson && <p className="text-body text-ink-2">{t.studentLink.page.none}</p>}
        {data?.lesson && (
          <StudentLessonPanel
            lesson={data.lesson}
            firstName={data.first_name}
            now={now}
            pending={join.isPending}
            error={join.error}
            keptName={keptGuestName(token)}
            onJoin={enter}
          />
        )}
      </div>
    </main>
  );
}
