import { USER_ROLES } from '@ab/catalog';
import { router } from 'expo-router';
import { z } from 'zod';
import type { GateStatus } from '@ab/mobile-kit';
import { backToRunningRoom } from '@ab/mobile-kit/room';

const gateStatus = z.enum([...USER_ROLES, 'booting', 'out']);

/** Each tree's own landing; null is '/', the admin's tabs, which no other gate can open. */
const TREE_HOME = z.record(gateStatus, z.string().nullable()).readonly().decode({
  admin: null,
  assistant: '/assistant/lessons',
  sales: '/sales/more',
  teacher: '/teacher/today',
  guardian: null,
  student: null,
  booting: null,
  out: '/login',
});

/** The landing of the tree this gate opens. */
export const homeOf = (gate: GateStatus): string => TREE_HOME[gate] ?? '/';

/**
 * Leaves a link screen: for the room running on this phone, which must never go on under another
 * screen, else for the tree's landing; replace, so back never returns to the link.
 */
export const goHomeFrom = (gate: GateStatus) => (): void => {
  if (!backToRunningRoom()) router.replace(homeOf(gate));
};
