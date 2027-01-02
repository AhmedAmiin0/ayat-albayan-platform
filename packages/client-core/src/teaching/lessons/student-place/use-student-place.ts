import {
  type PlacePreview,
  type PlaceResult,
  type PlaceScope,
  placeSeen,
  type StudentRemove,
} from '@ab/schedule';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { courseActionsKey, courseKeys } from '../../booking';
import { lessonPlaceCalls } from '../place-calls';
import { usePlacedStudents } from '../placed-students';
import { placeWriteKey } from './use-place-saving';
import { coveredBy, placeLines } from './student-place';
import type {
  PlacePicked,
  PlaceStudent,
  StudentPlaceInput,
  StudentPlaceView,
} from './student-place.types';

interface Choice {
  student: PlaceStudent | null;
  scope: PlaceScope;
  counted: boolean;
  /** One per choice: a retry of the same choice is the same request. */
  requestId: string;
}

interface PlaceBody {
  body: StudentRemove;
  counted: boolean;
}

interface Written extends Pick<StudentPlaceInput, 'lessonsKey'> {
  lessonId: string;
  studentId: string;
}

/** The lessons, this one as a course card opened it, and the card of the student who moved. */
const staleAfter = ({ lessonsKey, lessonId, studentId }: Written) => [
  lessonsKey,
  courseKeys.cardLesson(lessonId),
  courseActionsKey(studentId),
];

function usePlaceWrite({ call, lesson, action, lessonsKey, onDone }: StudentPlaceInput) {
  const calls = lessonPlaceCalls(call);
  const queryClient = useQueryClient();
  const at = { id: lesson.id };
  const send = {
    add: ({ body, counted }: PlaceBody): Promise<PlaceResult> =>
      calls.add(at, { ...body, counted }),
    remove: ({ body }: PlaceBody): Promise<PlaceResult> => calls.remove(at, body),
  };
  return useMutation({
    mutationKey: placeWriteKey(lesson.id),
    // Offline it is refused at once: nobody is kept in the form until a connection is back.
    networkMode: 'always',
    mutationFn: send[action],
    onSuccess: onDone,
    // Also after a refusal: the lesson may be another one than the screen shows.
    onSettled: (_result, _error, { body }) =>
      Promise.all(
        staleAfter({ lessonsKey, lessonId: lesson.id, studentId: body.studentId }).map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  });
}

function usePlacePreview({ call, lesson, action, lessonsKey }: StudentPlaceInput, id?: string) {
  const query = { studentId: id ?? '', action };
  return useQuery({
    queryKey: [...lessonsKey, 'places', lesson.id, query],
    queryFn: ({ signal }) => lessonPlaceCalls(call).preview({ id: lesson.id }, query, signal),
    enabled: id !== undefined,
  });
}

/** The lesson's own list until the read answers, and when it fails: nobody is ever missing. */
const useLeaving = (input: StudentPlaceInput) =>
  usePlacedStudents(input, input.action === 'remove') ?? input.lesson.students;

interface Shown extends PlacePicked {
  student: PlaceStudent | null;
  preview: PlacePreview | undefined;
}

function linesOf({ words, action, day }: StudentPlaceInput, { student, preview, ...place }: Shown) {
  if (!student || !preview) return null;
  return placeLines(words, { action, student, place, preview }, day);
}

/** On the weekly rule alone and not free to leave it: nothing to take them off. */
const canSave = ({ scope, lessons }: Pick<PlacePicked, 'scope' | 'lessons'>): boolean =>
  scope === 'remaining' || lessons > 0;

/** The form that puts a student on a booked lesson, or takes one off, on web and phone. */
export function useStudentPlace(input: StudentPlaceInput): StudentPlaceView {
  const [choice, setChoice] = useState<Choice>(() => ({
    ...{ student: null, scope: 'one', counted: true },
    requestId: input.newId(),
  }));
  const { student, counted, requestId: clientRequestId } = choice;
  const read = usePlacePreview(input, student?.id);
  const write = usePlaceWrite(input);
  const leaving = useLeaving(input);
  const covered = coveredBy(read.data, choice);
  const change = (patch: Partial<Choice>) => {
    if (write.isPending) return;
    write.reset();
    setChoice((was) => ({ ...was, ...patch, requestId: input.newId() }));
  };
  return {
    ...{ ...covered, student, counted, leaving },
    lines: linesOf(input, { ...covered, student, counted, preview: read.data }),
    pick: (next) => change({ student: next }),
    setScope: (scope) => change({ scope }),
    setCounted: (next) => change({ counted: next }),
    // A failed refresh keeps the answer that is there, and the choices with it.
    previewError: read.data ? null : read.error,
    retryPreview: () => void read.refetch(),
    isReady: read.data !== undefined && canSave(covered),
    isSaving: write.isPending,
    error: write.error,
    save: () => {
      if (!student || !read.data || !canSave(covered) || write.isPending) return;
      const seen = placeSeen(input.lesson, covered.lessons);
      const body = { studentId: student.id, scope: covered.scope, seen, clientRequestId };
      write.mutate({ body, counted });
    },
  };
}
