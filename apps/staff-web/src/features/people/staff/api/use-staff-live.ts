import { connectStaffLive } from '@ab/client-core';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '@ab/web-kit';
import { useStaffReadable } from './use-staff-readable';

/** The open page follows what others change; only who may read the list may hear of it. */
export function useStaffLive(): void {
  const client = useQueryClient();
  const allowed = useStaffReadable();
  useEffect(() => (allowed ? connectStaffLive(supabase, client) : undefined), [allowed, client]);
}
