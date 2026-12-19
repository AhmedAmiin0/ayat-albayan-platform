import { useNativeRoom, type BackSource } from '@ab/mobile-kit/room';
import { useNavigation } from 'expo-router';
import { t, usePublicConfig } from '@ab/mobile-kit';
import { useChildLessons } from '@/portal';
import { back } from '@/room/FamilyRoomRoute/family-room-route.helpers';
import { useFamilyRoomChat } from '@/room/use-family-room-chat';
import type { FamilyRoomProps } from './FamilyRoom.types';
import { joinFor, openInBrowser } from './family-room.helpers';

export function useFamilyRoom({ link }: FamilyRoomProps) {
  const native = useNativeRoom();
  const chat = useFamilyRoomChat(link.studentId);
  const lessons = useChildLessons(link.studentId).data?.lessons ?? [];
  const navigation = useNavigation();
  const backSource: BackSource = (listener) => navigation.addListener('beforeRemove', listener);
  const browser = openInBrowser(link);
  const config = usePublicConfig();
  return {
    native,
    chat,
    /** Who the lesson says is inside (its `room.inRoom`), from the child's lessons read. */
    presence: lessons.find((l) => l.id === link.lessonId)?.room?.inRoom ?? [],
    backSource,
    /** The shared mushaf page: the family follows and watches, the switch only hides sharing. */
    mushaf: { enabled: config.classroom_mushaf_enabled },
    /** The lesson's books: the family follows and, once the teacher allows it, highlights. */
    books: { enabled: config.classroom_books_enabled },
    /** The watch-together video: the family follows, and may start one when allowed. */
    video: { enabled: config.classroom_video_enabled },
    /** The whiteboard drawn on the phone; off: the web's board video, as before. */
    board: { enabled: config.classroom_phone_board_enabled },
    /** The phone's screen share: a family member shares once the teacher allows it. */
    share: { enabled: config.classroom_phone_share_enabled },
    fetchJoin: joinFor(link),
    onBrowser: () => void browser(),
    again: { label: t.mobileRoom.openInBrowser, onPress: () => void browser().then(back) },
  };
}
