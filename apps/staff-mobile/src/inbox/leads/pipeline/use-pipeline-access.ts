import type { Permission } from '@ab/catalog';
import { crmSectionOn } from '@ab/settings';
import { useMeActor, usePermissions, usePublicConfig } from '@ab/mobile-kit';
import { z } from 'zod';
import type { PipelineAccess } from './pipeline.types';

const baseSchema = z.enum(['admin', 'sales']);

/**
 * crm_pipeline_enabled, the admin or sales base role and the keys (docs/77-crm-pipeline-plan
 * «Who sees and moves»): a teacher or assistant is refused whatever its keys say; off grants
 * nothing, so no pipeline read is ever sent.
 */
export function usePipelineAccess(): PipelineAccess {
  const config = usePublicConfig();
  const on = crmSectionOn(config, 'pipeline');
  const can = usePermissions();
  const actor = useMeActor();
  const base = baseSchema.safeParse(actor?.role).data ?? null;
  const holds = (key: Permission): boolean => on && base !== null && can(key);
  return {
    on,
    base,
    read: holds('pipeline.read'),
    move: holds('pipeline.move'),
    inbox: holds('inbox.read'),
    contacts: holds('contacts.read'),
    custom: on && config.crm_pipeline_source === 'custom',
    me: actor?.id ?? null,
  };
}
