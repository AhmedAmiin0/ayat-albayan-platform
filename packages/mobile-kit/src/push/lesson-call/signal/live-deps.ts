import { env } from '../../../lib/http/env';
import { lessonCallPort } from '../lesson-call.registry';
import type { CallLink } from '../lesson-call.types';
import { readCallViewer } from './call-viewer';
import type { CallDeps } from './signal.types';

/** The phone's own port, viewer and API url, with the app's room link. */
export const liveCallDeps = (link: CallLink): CallDeps => ({
  port: lessonCallPort(),
  link,
  viewer: readCallViewer,
  apiUrl: () => env.apiUrl,
});
