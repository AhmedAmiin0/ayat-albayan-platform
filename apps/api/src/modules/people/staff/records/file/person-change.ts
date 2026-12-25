import type { StaffError } from '@ab/shared';
import { badRequest } from '@/common/http/errors';
import type { StaffLink, StaffPersonRow } from '@/modules/people/staff/records/store';
import type { PersonChange, StaffChange } from './file.types';

const isLinked = (link: StaffLink): boolean => link.teacher_id !== null || link.profile_id !== null;
const isSet = (value: string | null | undefined): boolean => typeof value === 'string';

const namesPerson = ({ teacher_id, profile_id }: StaffChange): boolean =>
  teacher_id !== undefined || profile_id !== undefined;

/**
 * Whoever sends a link names the person anew, so the other one is not kept: a teacher brings the
 * login they have, a login the teacher it belongs to.
 */
const linkAfter = (person: StaffPersonRow, change: StaffChange): StaffLink =>
  namesPerson(change)
    ? { teacher_id: change.teacher_id ?? null, profile_id: change.profile_id ?? null }
    : person;

const isAnother = (next: string | null, now: string | null): boolean =>
  next !== null && next !== now;

/** A teacher counts as a login: the row follows the one the teacher has, now or later. */
export function givesAnotherLogin(person: StaffPersonRow, change: StaffChange): boolean {
  const { teacher_id, profile_id } = linkAfter(person, change);
  return isAnother(teacher_id, person.teacher_id) || isAnother(profile_id, person.profile_id);
}

const OWN_NOTHING = { own_name: null, own_phone_e164: null };

const sentOwn = ({ own_name, own_phone_e164 }: StaffChange) => ({
  ...(own_name === undefined ? {} : { own_name }),
  ...(own_phone_e164 === undefined ? {} : { own_phone_e164 }),
});

const namesThemselves = ({ own_name, own_phone_e164 }: StaffChange): boolean =>
  isSet(own_name) || isSet(own_phone_e164);

/** Whoever lets go of a teacher or login needs a name of their own instead. */
const losesName = (person: StaffPersonRow, { own_name }: StaffChange): boolean =>
  own_name === null || (isLinked(person) && !isSet(own_name));

/** Why the change would leave nobody named, or two names for one person. */
function problemOf(person: StaffPersonRow, change: StaffChange): StaffError | undefined {
  const linked = isLinked(linkAfter(person, change));
  if (linked && namesThemselves(change)) return 'own_name_linked';
  return !linked && losesName(person, change) ? 'own_name_needed' : undefined;
}

/** The part of a change that says who the person is; 400 when it would leave nobody named. */
export function personChange(person: StaffPersonRow, change: StaffChange): PersonChange {
  const problem = problemOf(person, change);
  if (problem) throw badRequest(problem);
  if (!namesPerson(change)) return { link: null, fields: sentOwn(change) };
  const { teacher_id, profile_id } = linkAfter(person, change);
  const link = { teacher_id, profile_id };
  return isLinked(link)
    ? { link, fields: { ...link, ...OWN_NOTHING } }
    : { link: null, fields: { ...link, ...sentOwn(change) } };
}
