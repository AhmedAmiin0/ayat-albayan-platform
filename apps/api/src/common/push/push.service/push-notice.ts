import type { UserRole } from '@ab/catalog';
import { lockScreenText, withoutEmails } from '@/common/push/dispatch/push.lock-screen';
import { dataFor, textFor, wordsFor } from '@/common/push/dispatch/reader-text';
import { pushText } from '@/common/push/expo/expo-push';
import type { PushNotice, PushTarget } from './push.service.types';

/** An event as it was sent, before anybody reads it. */
export function noticeOf(target: PushTarget): PushNotice {
  const title = target.title ? { title: target.title } : {};
  const data = { kind: target.kind, ...target.data };
  return {
    text: { ...pushText(target.kind, target.vars, target.body), ...title },
    device: lockScreenText(target),
    data,
    deviceData: { ...data, ...target.deviceData },
  };
}

/** The same event as a login of this role may read it. */
export function noticeFor(role: UserRole | null, target: PushTarget): PushNotice {
  const notice = noticeOf(wordsFor(role, target));
  const device = lockScreenText(wordsFor(role, withoutEmails(target)));
  return {
    text: textFor(role, notice.text),
    device: textFor(role, device),
    data: dataFor(role, notice.data),
    deviceData: dataFor(role, notice.deviceData),
  };
}
