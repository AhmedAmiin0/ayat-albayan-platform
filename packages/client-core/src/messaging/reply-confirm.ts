import { lessonActionRoutes } from '@ab/schedule';
import { salesLessonActionRoutes } from '@ab/shared';
import type { RouteOwner as ConfirmRoute } from '@ab/catalog';
import type { Call } from '../core/http';

/** Confirms a quick reply's lesson on the viewer's route, as replyRights chose it; no message. */
export function replyConfirm(
  call: Call,
): (input: { lessonId: string; route: ConfirmRoute }) => Promise<unknown> {
  const byRoute: Record<ConfirmRoute, (id: string) => Promise<unknown>> = {
    sales: (id) => call({ route: salesLessonActionRoutes.confirm, params: { id } }),
    admin: (id) => call({ route: lessonActionRoutes.confirm, params: { id } }),
  };
  return (input) => byRoute[input.route](input.lessonId);
}
