import { router, type Href } from 'expo-router';
import type { GateStatus } from '@ab/mobile-kit';

/** Each tree's own landing: '/' is the admin's tabs, which no other gate can open. */
const TREE_HOME: Partial<Record<GateStatus, Href>> = {
  assistant: '/assistant/lessons',
  sales: '/sales/more',
  teacher: '/teacher/today',
  out: '/login',
};

/** Leaves a link screen for the tree's landing; replace, so back never returns to the link. */
export const goHomeFrom = (gate: GateStatus) => (): void => router.replace(TREE_HOME[gate] ?? '/');
