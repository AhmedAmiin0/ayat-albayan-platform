import type { RoleForm } from '@/features/people/roles/role-form';

export interface RoleFieldsProps {
  form: RoleForm;
  nameError?: string | undefined;
  /** An existing role keeps its base role. */
  locked: boolean;
  baseHint: string;
  onNameAr: (value: string) => void;
  onNameEn: (value: string) => void;
  onBaseRole: (value: string) => void;
}
