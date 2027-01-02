import { useIsMutating } from '@tanstack/react-query';

export const placeWriteKey = (lessonId: string) => ['place-write', lessonId] as const;

/**
 * The students of this lesson are being changed: whatever holds the form (the drawer, the sheet)
 * stays open until the answer, which would else close another form or say a refusal to nobody.
 */
export const usePlaceSaving = (lessonId: string): boolean =>
  useIsMutating({ mutationKey: placeWriteKey(lessonId) }) > 0;
