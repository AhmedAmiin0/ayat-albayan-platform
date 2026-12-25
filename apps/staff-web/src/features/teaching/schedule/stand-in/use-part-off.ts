import { apiErrorCode } from '@ab/client-core';
import { HR_PART_OFF } from '@ab/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { publicConfigQuery } from '@ab/web-kit';

/**
 * The part was switched off while its page is open: the settings, kept for minutes, are read again
 * and LeaveGate closes the page.
 */
export function usePartOff(error: unknown): void {
  const queryClient = useQueryClient();
  const off = apiErrorCode(error) === HR_PART_OFF;
  useEffect(() => {
    if (off) void queryClient.invalidateQueries({ queryKey: publicConfigQuery.queryKey });
  }, [off, queryClient]);
}
