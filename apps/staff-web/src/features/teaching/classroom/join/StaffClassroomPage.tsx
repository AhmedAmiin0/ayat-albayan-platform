import type { RoomJoinResult } from '@ab/schedule';
import type { ClockCycle } from '@ab/time';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  Button,
  FormAlert,
  useClock,
  ApiError,
  t,
  joinRoom,
  classroomErrorText,
  opensAtOf,
  opensAtText,
} from '@ab/web-kit';
import {
  ClassroomRoom,
  RoomClosing,
  staffEndedRoom,
  useKeptPresses,
  useWarmRoomEngine,
} from '@ab/web-kit/room';
import type { RoomClient } from '@ab/web-kit';
import { classroomKeys } from '@/features/teaching/classroom/api/classroom.keys';
import { useClassroomBooks } from '@/features/teaching/classroom/books';
import { useClassroomMushaf } from '@/features/teaching/classroom/mushaf';
import { useVideoSwitch } from '@/features/teaching/classroom/video-switch';
import { useRoomBack } from './use-room-back';

/** Who mints the token: the lesson's room by default, an internal meeting's (joinMeeting) otherwise. */
type Joiner = (id: string) => Promise<RoomJoinResult>;

/** One token per attempt (never cached, never refetched on focus): a fresh identity each time. */
function useJoin(lessonId: string, attempt: number, join: Joiner) {
  return useQuery({
    queryKey: classroomKeys.join(lessonId, attempt),
    queryFn: () => join(lessonId),
    retry: false,
    gcTime: 0,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

function Notice({
  children,
  onRetry,
  onBack,
}: {
  children: string;
  onRetry: () => void;
  onBack: (() => void) | undefined;
}) {
  return (
    <main className="mx-auto grid min-h-dvh max-w-[520px] content-center gap-4 bg-page p-4">
      <FormAlert>{children}</FormAlert>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" onClick={onRetry}>
          {t.classroom.retry}
        </Button>
        {onBack && (
          <Button type="button" variant="ghost" onClick={onBack}>
            {t.mobileRoom.back}
          </Button>
        )}
      </div>
    </main>
  );
}

interface Props {
  lessonId: string;
  make?: () => RoomClient;
  join?: Joiner;
  /** A refused join in the page's own words (a meeting's, meetingJoinProblem); the lesson's by default. */
  problem?: (error: unknown) => string;
}

/** The room is gone for good: the staff's closing screen, nothing more to tell. */
const FINAL = { kind: 'final', variant: 'staff', failure: null, context: null } as const;

/** A 403 with opens_at says when it opens; every other code has its own line. */
function lessonProblem(error: unknown, cycle: ClockCycle): string {
  const opens = error instanceof ApiError && error.status === 403 ? opensAtOf(error) : null;
  return opens !== null ? opensAtText(opens, cycle) : classroomErrorText(error);
}

/** /classroom/:lessonId for admin, the lesson's teacher and the assigned assistant; /meeting/:id with `join`. */
export function StaffClassroomPage({ lessonId, make, join: joiner = joinRoom, problem }: Props) {
  useWarmRoomEngine();
  const { cycle } = useClock();
  const problemOf = problem ?? ((e: unknown) => lessonProblem(e, cycle));
  const [attempt, setAttempt] = useState(0);
  // Here, not in the room: a rejoin remounts the room and must not bring a closed notice back.
  const [noticeClosed, setNoticeClosed] = useState(false);
  const presses = useKeptPresses();
  const queryClient = useQueryClient();
  const join = useJoin(lessonId, attempt, joiner);
  const shared = { lessonId, role: join.data?.role, lesson: joiner === joinRoom };
  const mushaf = useClassroomMushaf(shared);
  const books = useClassroomBooks(shared);
  const video = useVideoSwitch();
  const onBack = useRoomBack();
  const retry = () => {
    queryClient.removeQueries({ queryKey: classroomKeys.joins(lessonId) });
    setAttempt((n) => n + 1);
  };

  if (join.isPending) {
    return (
      <main className="grid min-h-dvh place-items-center bg-page">
        <p role="status" className="text-sm text-ink-2">
          {t.classroom.joining}
        </p>
      </main>
    );
  }
  const ended = staffEndedRoom(join.error, lessonId);
  if (ended) return <RoomClosing {...FINAL} onRejoin={retry} onBack={onBack} ended={ended} />;
  if (join.error)
    return (
      <Notice onRetry={retry} onBack={onBack}>
        {problemOf(join.error)}
      </Notice>
    );
  return (
    <ClassroomRoom
      join={join.data}
      {...(make && { make })}
      onRejoin={retry}
      presses={presses}
      onBack={onBack}
      mushaf={mushaf}
      books={books}
      video={video}
      inApp={{ closed: noticeClosed, onClose: () => setNoticeClosed(true) }}
    />
  );
}
