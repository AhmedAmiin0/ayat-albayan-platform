import type { PaperKind } from '@/account/staff/MyPapersScreen/MyPapersScreen.types';

export interface NeededPapersProps {
  kinds: readonly PaperKind[];
  onPick: (kindId: string) => void;
}
