import { newClientId } from '@ab/client-core';
import { useRoomBookMarksSave } from '@ab/client-core/books';
import { studentsOf, useRoomMarksSave } from '@ab/client-core/mushaf';
import { call, publicConfigQuery, usePermissions, usePublicConfig } from '@ab/mobile-kit';
import type { BookRoomOptions, MushafRoomOptions } from '@ab/mobile-kit/room';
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

/** The phone keeps the settings for a day: a saved «off» may be old, only a fresh answer counts. */
function useSettingsKnown(): boolean {
  const { isSuccess, isStale } = useQuery(publicConfigQuery);
  return isSuccess && !isStale;
}

/**
 * The shared mushaf page and the lesson's books in a staff room: each admin switch and, once the
 * join says this user is the lesson's teacher, the lesson's students and each save to one
 * student's report (docs/73, docs/74); and the watch-together video's and the phone screen share's
 * switches (docs/78). A teacher with books.upload_own uploads a PDF from the books sheet.
 */
export function useStaffMushaf(target: RoomTarget | null) {
  const config = usePublicConfig();
  const enabled = config.classroom_mushaf_enabled;
  const booksOn = config.classroom_books_enabled;
  const [role, setRole] = useState<JoinRole | null>(null);
  const saves = savesToReport({ target, role, enabled: enabled || booksOn });
  const lessonId = target?.id ?? '';
  const form = useQuery({ ...reportFormQuery(lessonId), enabled: saves });
  const make = newClientId;
  const onSaveMarks = useRoomMarksSave({ call, lessonId, make });
  const onSaveBookMarks = useRoomBookMarksSave({ call, lessonId, make });
  const students = studentsOf(form.data);
  const options: MushafRoomOptions = saves ? { enabled, onSaveMarks, students } : { enabled };
  const shelf = {
    enabled: booksOn,
    known: useSettingsKnown(),
    canUpload: usePermissions()('books.upload_own'),
    maxMb: config.books_max_mb,
  };
  const books: BookRoomOptions = saves
    ? { ...shelf, onSaveMarks: onSaveBookMarks, students }
    : shelf;
  const video = { enabled: config.classroom_video_enabled };
  const share = { enabled: config.classroom_phone_share_enabled };
  return { options, books, video, share, onJoinedAs: setRole };
}
