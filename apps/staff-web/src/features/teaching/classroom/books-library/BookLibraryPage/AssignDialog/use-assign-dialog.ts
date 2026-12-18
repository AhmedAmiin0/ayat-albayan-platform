import { bookAssignSchema, type AssignedAudience } from '@ab/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { t, teacherLabel } from '@ab/web-kit';
import { teacherOptionsQuery } from '@/features/people/students';
import { bookWrites } from '@/features/teaching/classroom/books-library/api';
import { AUDIENCE_OPTIONS, startAudience, startTeachers } from './assign-dialog.helpers';
import type { AssignDialogProps } from './AssignDialog.types';

const a = t.bookLibrary.assignDialog;

/** All teachers, or the chosen ones (at least one, as the API's bookAssignSchema says). */
export function useAssignDialog({ book, onClose }: AssignDialogProps) {
  const teachers = useQuery(teacherOptionsQuery);
  const save = useMutation(bookWrites(useQueryClient()).assign);
  const [audience, setAudience] = useState<AssignedAudience>(startAudience(book));
  const [chosen, setChosen] = useState<string[]>(startTeachers(book));
  const [tried, setTried] = useState(false);
  const teacherIds = audience === 'chosen' ? chosen : [];
  const body = bookAssignSchema.safeParse({ audience, teacher_ids: teacherIds });
  return {
    title: a.title.replace('{title}', book.title),
    options: AUDIENCE_OPTIONS,
    audience,
    choosing: audience === 'chosen',
    teacherList: teachers,
    teachers: (teachers.data ?? []).map((tc) => ({
      id: tc.id,
      label: teacherLabel(tc),
      checked: chosen.includes(tc.id),
    })),
    error: tried && !body.success ? a.needTeacher : undefined,
    saveFailed: save.isError,
    busy: save.isPending,
    setAudience,
    toggle: (id: string, on: boolean) =>
      setChosen((now) => (on ? [...now, id] : now.filter((x) => x !== id))),
    submit: () => {
      setTried(true);
      if (body.success) save.mutate({ id: book.id, body: body.data }, { onSuccess: onClose });
    },
  };
}
