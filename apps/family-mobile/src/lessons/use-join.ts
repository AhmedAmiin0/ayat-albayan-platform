import type { PortalLesson, PortalWayIn } from '@ab/shared';
import { useMutation } from '@tanstack/react-query';
import { Linking, Vibration } from 'react-native';
import { portalSend } from '@/portal';
import { enterRoom, joinWay, useRoomsInApp } from '@/room';
import type { WayIn as JoinWay } from '@ab/client-core';

// Classroom opens in-app while family_meetings_in_app is on, else a signed browser link.

/** A light tap under the finger (React Native's own vibration: no native module to ship). */
const HAPTIC_MS = 12;

type UrlOf = (lesson: PortalLesson, studentId: string) => Promise<string>;

class NoWayIn extends Error {}

const URL_OF: Record<PortalWayIn, UrlOf> = {
  external: async (lesson) => lesson.meeting_url ?? Promise.reject(new NoWayIn()),
  classroom: async (lesson, studentId) =>
    (await portalSend.roomLink({ studentId, lessonId: lesson.id })).url,
  none: async () => Promise.reject(new NoWayIn()),
};

interface JoinFrom {
  studentId: string;
  /** Is the screen that joins still in front? None: the join opens wherever the person is. */
  here?: (() => boolean) | undefined;
}

type Enter = (lesson: PortalLesson, from: JoinFrom) => Promise<void>;

const ENTER: Record<JoinWay, Enter> = {
  room: (lesson, { studentId, here }) => enterRoom({ studentId, lessonId: lesson.id }, here),
  link: async (lesson, { studentId, here = () => true }) => {
    const url = await URL_OF[lesson.way_in](lesson, studentId);
    if (here()) await Linking.openURL(url);
  },
};

/** Opens the lesson: the in-app room, or the browser (or the Meet app); `error` when it failed. */
export function useJoin(studentId: string, here?: () => boolean) {
  const inApp = useRoomsInApp();
  return useMutation({
    onMutate: () => Vibration.vibrate(HAPTIC_MS),
    mutationFn: (lesson: PortalLesson) =>
      ENTER[joinWay(lesson.way_in, inApp)](lesson, { studentId, here }),
  });
}
