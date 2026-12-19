import type { LessonCallPort } from './lesson-call.port';
import type { CallFacts } from './lesson-call.types';

/** Only a build with the module says anything: the API then may send it the data-only call. */
export async function callFactsOf(port: LessonCallPort): Promise<CallFacts | undefined> {
  if (!port.available) return undefined;
  return { callScreen: true, fullScreenOk: await port.canFullScreen() };
}
