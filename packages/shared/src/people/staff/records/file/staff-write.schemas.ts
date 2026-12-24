import { hasAnyValue, id, localDate, partialOf, personName, phoneE164 } from '@ab/core';
import { z } from 'zod';
import { workKindSchema } from './staff-file.schemas';

const links = z.object({ teacher_id: id().nullish(), profile_id: id().nullish() });

const fields = links.extend({
  own_name: personName.max(120).nullish(),
  own_phone_e164: phoneE164.nullish(),
  job_title: z.string().trim().min(1).max(80).nullish(),
  department_id: id().nullish(),
  manager_id: id().nullish(),
  work_kind: workKindSchema.nullish(),
  lives_abroad: z.boolean().nullish(),
  started_on: localDate.nullish(),
});

type Row = z.infer<typeof fields>;
const isSet = (value: string | null | undefined): boolean => typeof value === 'string';
const isLinked = (row: Row): boolean => isSet(row.teacher_id) || isSet(row.profile_id);
const isOwn = (row: Row): boolean => isSet(row.own_name) || isSet(row.own_phone_e164);

/**
 * POST /hr/staff: a teacher, a login, both, or somebody with neither, who then needs a name of
 * their own. 409 person_taken, login_mismatch.
 */
export const staffCreateSchema = fields
  .extend({ applicant_id: id().nullish() })
  .refine((row) => isLinked(row) || isSet(row.own_name), {
    message: 'own_name_needed',
    path: ['own_name'],
  })
  .refine((row) => !(isLinked(row) && isOwn(row)), {
    message: 'own_name_linked',
    path: ['own_name'],
  });
export type StaffCreate = z.input<typeof staffCreateSchema>;

/** PATCH /hr/staff/:id: linking a person drops their own name and phone. */
export const staffPatchSchema = partialOf(fields)
  .extend({ version: z.int() })
  .refine(({ version: _, ...changes }) => hasAnyValue(changes), { message: 'empty_update' })
  .refine((row) => !(isLinked(row) && isOwn(row)), {
    message: 'own_name_linked',
    path: ['own_name'],
  });
export type StaffPatch = z.input<typeof staffPatchSchema>;
