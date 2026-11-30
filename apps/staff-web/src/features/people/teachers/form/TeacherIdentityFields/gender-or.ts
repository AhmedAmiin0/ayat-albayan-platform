import { GENDERS } from '@ab/catalog';
import { z } from 'zod';

const gender = z.enum(GENDERS);

type Gender = z.infer<typeof gender>;

/** The picked gender, or `fallback` when the value is not one. */
export const genderOr = (value: string, fallback: Gender): Gender =>
  gender.catch(fallback).parse(value);
