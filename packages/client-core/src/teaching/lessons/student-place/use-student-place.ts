import { type PlaceResult, type PlaceScope, placeSeen, type StudentRemove } from '@ab/schedule';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { lessonPlaceCalls } from '../place-calls';
import { coveredBy, placeLines } from './student-place';
import type { PlaceStudent, StudentPlaceInput, StudentPlaceView } from './student-place.types';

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
    mutationFn: send[action],
    onSuccess: onDone,
    // Also after a refusal: the lesson may be another one than the screen shows.
    onSettled: () => queryClient.invalidateQueries({ queryKey: lessonsKey }),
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

/** The form that puts a student on a booked lesson, or takes one off, on web and phone. */
export function useStudentPlace(input: StudentPlaceInput): StudentPlaceView {
  const [choice, setChoice] = useState<Choice>(() => ({
    ...{ student: null, scope: 'one', counted: true },
    requestId: input.newId(),
  }));
  const { student, counted, requestId: clientRequestId } = choice;
  const read = usePlacePreview(input, student?.id);
  const write = usePlaceWrite(input);
  const covered = coveredBy(read.data, choice.scope);
  const change = (patch: Partial<Choice>) => {
    write.reset();
    setChoice((was) => ({ ...was, ...patch, requestId: input.newId() }));
  };
  return {
    ...{ ...covered, student, counted },
    lines: read.data
      ? placeLines(input.words, {
          ...{ action: input.action, preview: read.data },
          place: { ...covered, counted },
        })
      : null,
    pick: (next) => change({ student: next }),
    setScope: (scope) => change({ scope }),
    setCounted: (next) => change({ counted: next }),
    hasPreviewFailed: read.isError,
    retryPreview: () => void read.refetch(),
    isReady: read.data !== undefined,
    isSaving: write.isPending,
    error: write.error,
    save: () => {
      if (!student || !read.data) return;
      const seen = placeSeen(input.lesson, covered.lessons);
      const body = { studentId: student.id, scope: covered.scope, seen, clientRequestId };
      write.mutate({ body, counted });
    },
  };
}
