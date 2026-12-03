import { mayInvitePhones } from '@ab/schedule';
import { useQuery } from '@tanstack/react-query';
import { meQueryOptions } from '@ab/client-core';
import { call } from '@ab/mobile-kit';
import { z } from 'zod';

const roleSchema = z.object({ role: z.string() });

/** The `role` of GET /auth/me, or null (no answer yet, an older API). */
export function roleOf(me: unknown): string | null {
  return roleSchema.safeParse(me).data?.role ?? null;
}

/** Admin and sales only; hidden until /auth/me answers. */
export function useMayInvitePhones(): boolean {
  const me = useQuery(meQueryOptions(call));
  return mayInvitePhones(roleOf(me.data));
}
