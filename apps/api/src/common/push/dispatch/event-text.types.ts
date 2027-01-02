import type { AnyPushKind } from '@ab/catalog';
import type { PushText } from '@/common/push/expo/expo-push';

/** What an event says, whoever reads it: its kind's words unless it brings its own. */
export interface EventWords {
  kind: AnyPushKind;
  vars: Record<string, string | number>;
  title?: string | undefined;
  wording?: PushText | undefined;
  /** Its own body alone: the title stays the kind's. */
  body?: string | undefined;
}
