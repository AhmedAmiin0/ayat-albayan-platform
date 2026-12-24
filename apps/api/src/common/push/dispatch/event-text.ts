import { pushText, type PushText } from '@/common/push/expo/expo-push';
import type { EventWords } from './event-text.types';

/** The bell row's text: the kind's or the event's wording, under the event's own title if any. */
export function eventText(event: EventWords): PushText {
  const text = pushText(event.kind, event.vars, event.wording);
  return { title: event.title || text.title, body: text.body };
}
