import type { UserRole } from '@ab/catalog';
import { lockScreenText } from '@/common/push/dispatch/push.lock-screen';
import { dataFor, textFor } from '@/common/push/dispatch/reader-text';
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
export const noticeFor = (role: UserRole | null, notice: PushNotice): PushNotice => ({
  text: textFor(role, notice.text),
  device: textFor(role, notice.device),
  data: dataFor(role, notice.data),
  deviceData: dataFor(role, notice.deviceData),
});
