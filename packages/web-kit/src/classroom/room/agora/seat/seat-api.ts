import { agoraRoomRoutes } from '@ab/schedule';
import { publicCall } from '@ab/web-kit/lib/http/api';
import type { SeatApi } from './seat.types';

/** No login: the pass is the proof, for a guest's page as for a teacher's. */
export const seatApi = (pass: string): SeatApi => ({
  people: async () => (await publicCall({ route: agoraRoomRoutes.people, body: { pass } })).people,
  token: async () => (await publicCall({ route: agoraRoomRoutes.token, body: { pass } })).token,
  screen: (kind) => publicCall({ route: agoraRoomRoutes.screen, body: { pass, kind } }),
});
