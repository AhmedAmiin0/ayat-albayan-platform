import { appSideSchema } from '@ab/catalog';
import { usePathname } from 'expo-router';
import { z } from 'zod';
import { audience } from '../../auth/audience';
import { usePublicConfig } from '../../lib/query/public-config';
import { inRoom } from '../in-room';
import { storePort } from './store.registry';

const minBuildKey = z.enum(['app_min_build_staff', 'app_min_build_family']);
const MIN_BUILD_KEY = z.record(appSideSchema, minBuildKey).readonly().decode({
  staff: 'app_min_build_staff',
  family: 'app_min_build_family',
});

/** An unknown build stays open: only a build read from the binary is ever blocked. */
const below = (build: number | null, minimum: number): boolean =>
  build !== null && build < minimum;

/** This binary is older than its app's minimum (0 = off); a lesson is never covered. */
export function useOutdatedBuild(): boolean {
  const minimum = usePublicConfig()[MIN_BUILD_KEY[audience()]];
  const room = inRoom(usePathname());
  return !room && below(storePort().build(), minimum);
}
