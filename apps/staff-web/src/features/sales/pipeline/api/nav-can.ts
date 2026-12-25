import type { Permission } from '@ab/catalog';

const PIPELINE_KEYS: readonly Permission[] = ['pipeline.read', 'pipeline.manage'];

const isPipelineKey = (key: Permission): boolean => PIPELINE_KEYS.includes(key);

/**
 * The nav's `can` with the pipeline section switched: while crm_pipeline_enabled is off no
 * pipeline entry shows, whatever the keys say; every other entry is untouched.
 */
export const pipelineNavCan =
  (can: (key: Permission) => boolean, on: boolean) =>
  (key: Permission): boolean =>
    can(key) && (on || !isPipelineKey(key));
