import { newClientId } from '@ab/client-core';
import { studentsOf, useRoomMarksSave } from '@ab/client-core/mushaf';
import { call, usePublicConfig } from '@ab/mobile-kit';
import type { MushafRoomOptions } from '@ab/mobile-kit/room';
import type { JoinRole, RoomTarget } from '@ab/schedule';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { reportFormQuery } from '@/core/lib/query/report-form';

interface SaveGate {
  target: RoomTarget | null;
  role: JoinRole | null;
  enabled: boolean;
}

/** Only the lesson's teacher, by the join answer, saves to its report (a meeting has none). */
const savesToReport = ({ target, role, enabled }: SaveGate): boolean =>
  enabled && target?.kind === 'lesson' && role === 'teacher';

/**
 * The shared mushaf page of a staff room: the admin switch and, once the join says this user is
 * the lesson's teacher, the lesson's students and the save to one student's report; and the
 * watch-together video's and the phone screen share's switches (docs/78).
 */
export function useStaffMushaf(target: RoomTarget | null) {
  const config = usePublicConfig();
  const enabled = config.classroom_mushaf_enabled;
  const [role, setRole] = useState<JoinRole | null>(null);
  const saves = savesToReport({ target, role, enabled });
  const lessonId = target?.id ?? '';
  const form = useQuery({ ...reportFormQuery(lessonId), enabled: saves });
  const onSaveMarks = useRoomMarksSave({ call, lessonId, make: newClientId });
  const options: MushafRoomOptions = saves
    ? { enabled, onSaveMarks, students: studentsOf(form.data) }
    : { enabled };
  return {
    options,
    onJoinedAs: setRole,
    video: { enabled: config.classroom_video_enabled },
    share: { enabled: config.classroom_phone_share_enabled },
  };
}
