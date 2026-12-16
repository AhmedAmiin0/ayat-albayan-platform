import { teacherChatRoutes } from '@ab/shared';
import type { Call } from '../../../core/http';
import type { TeacherChatCalls } from './teacher-chat-api.types';

/** How teachers talk to families and from which number (docs/71 Part 2), on one api client. */
export function teacherChatCalls(call: Call): TeacherChatCalls {
  return {
    view: () => call({ route: teacherChatRoutes.view }),
    save: (body) => call({ route: teacherChatRoutes.save, body }),
  };
}
