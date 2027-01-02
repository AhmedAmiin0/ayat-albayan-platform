import { ApiError } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { staffFile, useStaffLive, useStaffReadable } from '@/features/people/staff/api';
import type { StaffFilePageProps } from './StaffFilePage.types';

const isMissing = (error: unknown): boolean => error instanceof ApiError && error.status === 404;

/** Switched off, without a right, and nobody's id all read alike, and only the last one asks. */
export function useStaffFilePage({ id }: StaffFilePageProps) {
  const readable = useStaffReadable();
  useStaffLive();
  const file = useQuery({ ...staffFile(id), enabled: readable });
  return { file, found: readable && !isMissing(file.error) };
}
