import { quickReplyIntent, replyWords, STOP_PHRASES } from '../quick-reply';
import type { OptOutAnswer, OptOutAsk } from './opt-out-asked.schemas';

// A stop of marketing messages is written only when the person clearly asked for it: our own stop
// button, or a message that is nothing but a stop phrase. A stop word inside a longer sentence is
// for staff to read (precision over recall, as in quick-reply.ts).

const STOPS: ReadonlySet<string> = new Set(STOP_PHRASES);

/** From a family this may mean the lesson package, not our marketing messages. */
const MAY_MEAN_PACKAGE: ReadonlySet<string> = new Set(['الغاء الاشتراك']);

const tappedStop = (ask: OptOutAsk): boolean =>
  ask.button !== null && quickReplyIntent(ask.button) === 'stop';

const unclearFromFamily = (ask: OptOutAsk, phrase: string): boolean =>
  MAY_MEAN_PACKAGE.has(phrase) && ask.sender === 'family' && !ask.answersMarketing;

const phraseAnswer = (ask: OptOutAsk, phrase: string): OptOutAnswer =>
  unclearFromFamily(ask, phrase) ? 'ask_staff' : 'stop';

/** Whether a message asks to stop marketing messages. */
export function optOutAsked(ask: OptOutAsk): OptOutAnswer {
  if (tappedStop(ask)) return 'stop';
  const phrase = replyWords(ask.text).join(' ');
  return STOPS.has(phrase) ? phraseAnswer(ask, phrase) : 'no';
}
