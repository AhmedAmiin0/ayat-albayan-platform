import type { studentLinkView } from '@/features/teaching/classroom/api/meetings-api';

export interface LinkBodyProps {
  data: Awaited<ReturnType<typeof studentLinkView>> | undefined;
  now: Date;
  pending: boolean;
  error: unknown;
  onJoin: (name: string) => void;
}
