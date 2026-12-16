import type { TeacherChatView } from '@ab/shared';
import { mockCall } from '@ab/testing/mock-call';

export const MAIN = '1c0e7c52-5d8a-4d5e-9b0c-2f1a7d3e4b51';
const SPARE = '2d1f8d63-6e9b-4e6f-8c1d-3a2b8e4f5c62';
/** A number turned off or deleted since it was chosen: no longer in `numbers`. */
export const GONE = '3e2a9e74-7fac-4f70-9d2e-4b3c9f5a6d73';

/** GET /admin/teacher-chat: app mode, the usual number, the secret set, two enabled numbers. */
export function aTeacherChatView(over: Partial<TeacherChatView> = {}): TeacherChatView {
  return {
    mode: 'app',
    number_id: null,
    ref_ready: true,
    numbers: [
      { id: MAIN, label: 'Main line', purpose: 'chat' },
      { id: SPARE, label: 'Spare', purpose: 'notifications' },
    ],
    ...over,
  };
}

export const mockApi = mockCall();
