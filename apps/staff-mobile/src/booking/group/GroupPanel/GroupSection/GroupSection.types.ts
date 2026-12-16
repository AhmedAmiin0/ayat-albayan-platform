import type { GroupMember } from '@/booking/group/group.types';

export interface GroupSectionProps {
  /** The chat's family number: its children are siblings, not another family. */
  chatPhone: string;
  members: readonly GroupMember[];
  onAdd: (member: GroupMember) => void;
  onRemove: (id: string) => void;
}
