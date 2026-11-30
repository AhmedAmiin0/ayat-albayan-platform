import { isLinkedRole, type UserDetail, type UserRoleOption, type UserUpdate } from '@ab/shared';
import type { UserRole } from '@ab/catalog';
import { normalizePhone } from '@ab/core';
import { initialCreateForm, linkFields, recordNamed, type CreateForm } from './create-form';

/**
 * What the edit panel edits. `role_id` '' = the base role's own (system) role; the record fields
 * name the record of a new teacher / student / guardian role.
 */
export interface EditForm extends Pick<CreateForm, 'linked' | 'teacherMode' | 'newTeacher'> {
  email: string;
  full_name: string;
  phone: string;
  locale: 'ar' | 'en';
  tz: string;
  role: UserRole;
  role_id: string;
}

/** The custom role a user holds ('' when the held role is the system one). */
function customRoleId(d: UserDetail, options: readonly UserRoleOption[]): string {
  const held = options.find((o) => o.id === d.role_id);
  return held && !held.is_system ? held.id : '';
}

/** The role cannot change: the login has a record, or its role needs one (role_change_linked). */
export const roleLocked = (d: UserDetail): boolean => Boolean(d.linked) || isLinkedRole(d.role);

const opensRecord = (d: UserDetail, f: EditForm): boolean => !roleLocked(d) && isLinkedRole(f.role);

/** Save waits until the record of the new teacher / student / guardian role is named. */
export const recordMissing = (d: UserDetail, f: EditForm): boolean =>
  opensRecord(d, f) && !recordNamed(f);

export function initialEditForm(d: UserDetail, options: readonly UserRoleOption[]): EditForm {
  const { linked, teacherMode, newTeacher } = initialCreateForm();
  return {
    linked,
    teacherMode,
    newTeacher,
    email: d.email ?? '',
    full_name: d.full_name,
    phone: d.phone_e164 ?? '',
    locale: d.locale === 'en' ? 'en' : 'ar',
    tz: d.tz,
    role: d.role,
    role_id: customRoleId(d, options),
  };
}

const when = (changed: boolean, part: UserUpdate): UserUpdate => (changed ? part : {});

function typedE164(typed: string): string | null {
  const phone = typed.trim() ? normalizePhone(typed) : null;
  return phone?.ok ? phone.e164 : null;
}

function profileChanges(d: UserDetail, f: EditForm): UserUpdate {
  const email = f.email.trim().toLowerCase();
  const fullName = f.full_name.trim();
  const e164 = typedE164(f.phone);
  return {
    ...when(email !== (d.email ?? ''), { email }),
    ...when(fullName !== d.full_name, { full_name: fullName }),
    ...when(e164 !== d.phone_e164, { phone_e164: e164 }),
    ...when(f.locale !== d.locale, { locale: f.locale }),
    ...when(f.tz !== d.tz, { tz: f.tz }),
  };
}

function roleChanges(d: UserDetail, f: EditForm, options: readonly UserRoleOption[]): UserUpdate {
  const roleChanged = f.role !== d.role;
  return {
    ...when(roleChanged, { role: f.role }),
    ...when(roleChanged || f.role_id !== customRoleId(d, options), { role_id: f.role_id || null }),
    ...when(opensRecord(d, f), linkFields(f)),
  };
}

/** The PATCH body: only what changed (null when nothing did). Call after editErrors is empty. */
export function editBody(
  d: UserDetail,
  f: EditForm,
  options: readonly UserRoleOption[],
): UserUpdate | null {
  const body: UserUpdate = { ...profileChanges(d, f), ...roleChanges(d, f, options) };
  return Object.keys(body).length > 0 ? body : null;
}
