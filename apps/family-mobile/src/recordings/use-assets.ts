import { offPathKeys } from '@ab/client-core';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useScreenFocused, type ZoomPhotoProps } from '@ab/mobile-kit';
import { portalSend } from '@/portal';
import { openFile } from '@/ui';
import { assets } from './api';

/** A signed link lasts an hour; it is minted again after 50 minutes. */
const LINK_FRESH_MS = 50 * 60_000;
/** A signed link expires: never on the disk cache (a restart would replay a dead link). */
const meta = { noPersist: true };

export function useChildRecordings(studentId: string) {
  return useQuery({ ...assets.portalRecordingsQuery(studentId), subscribed: useScreenFocused() });
}

export function useLessonAssets(input: { studentId: string; lessonId: string }) {
  return useQuery({ ...assets.portalLessonAssetsQuery(input), subscribed: useScreenFocused() });
}

/** The recording's signed link for the in-app player (1 hour). */
export function useRecordingUrl(input: { studentId: string; recordingId: string }) {
  return useQuery({
    queryKey: offPathKeys.portalRecordingUrl(input.studentId, input.recordingId),
    queryFn: () => portalSend.fileUrl({ ...input, kind: 'recordings', id: input.recordingId }),
    staleTime: LINK_FRESH_MS,
    meta,
  });
}

/** A voice note's signed link for the in-app player. */
export function useLessonFileUrl(input: { studentId: string; fileId: string }) {
  return useQuery({
    queryKey: offPathKeys.portalLessonFileUrl(input.studentId, input.fileId),
    queryFn: () => assets.lessonFileUrl(input),
    staleTime: LINK_FRESH_MS,
    meta,
  });
}

/** A fresh link: a picture opens in the app's viewer, a PDF in the phone's own app. */
export function useOpenLessonFile(studentId: string, show: (picture: ZoomPhotoProps) => void) {
  return useMutation({
    mutationFn: async (file: { id: string; mime: string | null; title: string }) => {
      const { url } = await assets.lessonFileUrl({ studentId, fileId: file.id });
      await openFile({ url, mime: file.mime, title: file.title }, show);
    },
  });
}
