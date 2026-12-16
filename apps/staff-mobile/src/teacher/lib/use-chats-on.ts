import { canOpen } from '@/core/auth/route-permissions';
import { usePermissions } from '@ab/mobile-kit';
import { useTeacherPageOn } from '@/teacher/lib/teacher-pages';

/** The WhatsApp inbox opens for her: inbox.read and the academy's teacher chat mode is whatsapp. */
export function useChatsOn(): boolean {
  const can = usePermissions();
  const pageOn = useTeacherPageOn();
  return canOpen(can, 'chats') && pageOn('chats');
}
