import { type LessonCallPushData, publicLessonRingRoutes } from '@ab/schedule';
import { t } from '../../../lib/i18n/i18n';
import type { ShowCallParams } from '../lesson-call.types';
import type { ShowContext } from './signal.types';

const ROUTES = publicLessonRingRoutes;

const routeOf = (apiUrl: string, path: string, ringId: string): string =>
  `${apiUrl.replace(/\/+$/, '')}${path.replace(':id', encodeURIComponent(ringId))}`;

/** The LessonCall screen's props as the activity's launch options: strings only. */
function launchProps(ring: LessonCallPushData, ctx: ShowContext): Record<string, string> {
  return {
    callerName: ring.callerName,
    direction: ring.direction,
    startsAt: ring.startsAt,
    lessonLabel: ring.lessonLabel,
    ringSeconds: String(ring.ringSeconds),
    scheme: ctx.viewer.scheme,
    locale: ctx.viewer.locale,
    timeZone: ctx.viewer.timeZone,
  };
}

/** What the native module needs to ring, answer and decline one call. */
export function showParamsOf(ring: LessonCallPushData, ctx: ShowContext): ShowCallParams {
  return {
    ringId: ring.ringId,
    url: ctx.url,
    declineUrl: routeOf(ctx.apiUrl, ROUTES.decline.path, ring.ringId),
    answerUrl: routeOf(ctx.apiUrl, ROUTES.answer.path, ring.ringId),
    token: ring.token,
    title: t.notifications.lesson_call.title.replace('{caller}', ring.callerName),
    body: t.lessonCall.ringsYou[ring.direction],
    channelName: t.lessonCall.channel,
    callerName: ring.callerName,
    ringSeconds: ring.ringSeconds,
    props: launchProps(ring, ctx),
  };
}
