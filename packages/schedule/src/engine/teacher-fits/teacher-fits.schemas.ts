import { GENDERS } from '@ab/catalog';
import { id } from '@ab/core';
import { z } from 'zod';

/** Who put this teacher with this student: a person, or the app by itself. */
export const CHOSEN_BY = ['person', 'itself'] as const;
export const chosenBySchema = z.enum(CHOSEN_BY);
export type ChosenBy = z.infer<typeof chosenBySchema>;

/** For whom a list of teachers is: a student with a file, or the gender of a child without one. */
export const teachersForSchema = z.object({
  studentId: id().optional(),
  studentGender: z.enum(GENDERS).optional(),
});
export type TeachersFor = z.infer<typeof teachersForSchema>;

/** How a list was made for a girl: the academy lets only women teach her, or men too. */
export const GIRL_LISTS = ['women_only', 'women_first'] as const;
export const girlListSchema = z.enum(GIRL_LISTS);
export type GirlList = z.infer<typeof girlListSchema>;

/** What a card of such a list says beside the teacher's name. */
export const teacherCardSchema = z.object({
  gender: z.enum(GENDERS).optional(),
  /** Only in a list for a girl, the same on every card. */
  girl_list: girlListSchema.optional(),
  /** He teaches this girl today and may go on. */
  current_man: z.boolean().optional(),
});
export type TeacherCard = z.infer<typeof teacherCardSchema>;
