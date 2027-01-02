import { forbidden } from '@/common/http/errors';
import { can } from '@/common/auth/permissions';
import type { AuthUser } from '@/common/auth/verify-token';
import { z } from 'zod';
import type { PipelineViewer } from './board.types';

const baseSchema = z.enum(['admin', 'sales']);

/**
 * The viewer of the pipeline: an admin or sales base role, whatever a teacher or assistant role's
 * keys say (403 pipeline_forbidden). SQL derives the keys again from role_permissions.
 */
export function pipelineViewer(user: AuthUser): PipelineViewer {
  const base = baseSchema.safeParse(user.role);
  if (!base.success) throw forbidden('pipeline_forbidden');
  return {
    id: user.id,
    base: base.data,
    keys: user.permissions ?? [],
    canMove: can(user, 'pipeline.move'),
  };
}
