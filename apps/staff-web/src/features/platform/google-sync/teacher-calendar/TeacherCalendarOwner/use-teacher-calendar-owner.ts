import { TEACHER_CALENDAR_OWNERS, type TeacherCalendarOwner as Owner } from '@ab/catalog';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { t } from '@ab/web-kit';
import { meQuery } from '@/features/people/auth';
import {
  putTeacherCalendarOwner,
  teacherCalendarQuery,
} from '@/features/platform/google-sync/google-api';
import type { TeacherCalendarOwnerProps } from './TeacherCalendarOwner.types';

export function useTeacherCalendarOwner({ teacherId }: TeacherCalendarOwnerProps) {
  const noteId = useId();
  const admin = useQuery(meQuery).data?.role === 'admin';
  const query = useQuery({ ...teacherCalendarQuery(teacherId), enabled: admin });
  const client = useQueryClient();
  const [saved, setSaved] = useState(false);
  const save = useMutation({
    mutationFn: (owner: Owner) => putTeacherCalendarOwner({ teacherId, owner }),
    onSuccess: (view) => {
      client.setQueryData(teacherCalendarQuery(teacherId).queryKey, view);
      setSaved(true);
    },
  });
  const T = t.googleSync.teacherCalendar;
  return {
    admin,
    noteId,
    view: query.data,
    loadFailed: query.isError,
    options: TEACHER_CALENDAR_OWNERS.map((value) => ({ value, label: T[value] })),
    saved,
    save,
    choose: (owner: Owner) => {
      setSaved(false);
      save.mutate(owner);
    },
  };
}
