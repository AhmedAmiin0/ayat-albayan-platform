import { router } from 'expo-router';
import { useHolds } from '@ab/mobile-kit';
import type { RolesLinkState } from './RolesLink.types';

export function useRolesLink(): RolesLinkState {
  return {
    shown: useHolds('roles.manage'),
    open: () => router.push('/more/ops/roles'),
  };
}
