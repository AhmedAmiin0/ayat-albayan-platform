import {
  staffDepartmentCreateSchema,
  type StaffDepartment,
  type StaffDepartmentCreate,
  type StaffDepartmentPatch,
} from '@ab/shared';
import { z } from 'zod';
import { changedFields } from '@/features/people/staff/api';
import type { DepartmentValues } from './DepartmentDialog.types';

export const startOf = (department: StaffDepartment | null): DepartmentValues =>
  department ?? { name: '', leader: null, active: true };

export const bodyOf = ({ name, leader }: DepartmentValues): StaffDepartmentCreate => ({
  name,
  leader_id: leader?.id ?? null,
});

const editSchema = staffDepartmentCreateSchema
  .extend({ leader_id: z.uuid().nullable(), active: z.boolean() })
  .partial();

export const departmentPatch = (next: object, stored: StaffDepartment): StaffDepartmentPatch =>
  editSchema.parse(changedFields(next, { ...stored, ...bodyOf(stored) }));
