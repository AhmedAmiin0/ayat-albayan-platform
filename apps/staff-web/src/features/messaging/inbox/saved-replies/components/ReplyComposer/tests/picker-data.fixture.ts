import { currentServerNow } from '@ab/client-core';
export const OPEN = {
  session_open: true,
  last_inbound_at: currentServerNow().toISOString(),
  display_name: 'أم أحمد',
};
export const CONTEXT = { firstStudentName: 'أحمد' };
