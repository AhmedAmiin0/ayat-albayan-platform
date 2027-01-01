import { OPEN_LESSON_STATUSES } from '@ab/schedule';
import type { Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';
import { onPackage, PACKAGE_RULE } from '@/common/db/on-package';
import type { ReplyWindow } from './webhook.types';

const SELECT = `lesson_id, lesson:lessons!inner(status, ${PACKAGE_RULE})` as const;
const SENT = ['sent', 'delivered', 'read', 'sent_manually'] as const;

/**
 * docs/12 §3.5: never a message after the reply, e.g. a back-filled yes; else null. A group's
 * reminder is passed over: nobody confirms a group, so the yes was for the lesson before it.
 */
export async function recentAskedLesson(db: Db, input: ReplyWindow): Promise<string | null> {
  const sent = db
    .from('messages')
    .select(SELECT)
    .eq('direction', 'outbound')
    .eq('phone_e164', input.phone)
    .in('status', SENT)
    .gt('created_at', input.since.toISOString())
    .lte('created_at', input.until.toISOString())
    .in('lesson.status', OPEN_LESSON_STATUSES);
  const latest = onPackage(sent, 'lesson').order('created_at', { ascending: false }).limit(1);
  return rows(await latest)[0]?.lesson_id ?? null;
}
