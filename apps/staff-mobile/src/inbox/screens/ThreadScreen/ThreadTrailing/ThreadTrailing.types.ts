import type { ReactNode } from 'react';
import type { useThread } from '@/inbox/thread/hooks/use-thread';

export interface ThreadTrailingProps {
  admin: boolean;
  call: ReactNode;
  phone: string;
  query: ReturnType<typeof useThread>;
  sales: boolean;
}
