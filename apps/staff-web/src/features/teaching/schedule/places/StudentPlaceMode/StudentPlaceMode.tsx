import { placeActionSchema } from '@ab/schedule';
import { StudentPlaceForm } from '@/features/teaching/schedule/places/StudentPlaceForm';
import type { StudentPlaceModeProps } from './StudentPlaceMode.types';

/** The form while the drawer is at one of its two actions; nothing at any other. */
export function StudentPlaceMode({ mode, ...form }: StudentPlaceModeProps) {
  const action = placeActionSchema.safeParse(mode).data;
  return action ? <StudentPlaceForm key={action} action={action} {...form} /> : null;
}
