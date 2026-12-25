import type { TeacherCard } from '@ab/schedule';
import { byPath } from '@ab/testing/mock-call';
import { ABRAR } from '@/features/teaching/booking/wizard-fixture';

export const SARA = { id: 's-sara', name: 'سارة', code: 'AB-0001', gender: 'female' } as const;
export const ALI = { id: 's-ali', name: 'علي', code: 'AB-0002' } as const;

export const WOMAN = { ...ABRAR, id: 't-woman', display_name_ar: 'أبرار' };
export const SECOND = { ...ABRAR, id: 't-second', display_name_ar: 'هدى' };
export const MAN = { ...ABRAR, id: 't-man', display_name_ar: 'عمر', gender: 'male' as const };

export const cardsOf = <T extends object>(over: TeacherCard, ...options: T[]) =>
  options.map((option) => ({ ...option, ...over }));

/** The answer to a read, by a part of the asked path: each child's own list. */
export const byPart = (lists: Record<string, unknown[]>) =>
  byPath((path: string) => {
    const key = Object.keys(lists).find((part) => path.includes(part));
    return key === undefined ? Promise.reject(new Error(path)) : Promise.resolve(lists[key]);
  });
