import type { TeacherCard } from '@ab/schedule';
import { ABRAR } from '@/features/teaching/booking/wizard-fixture';

export const SARA = { id: 's-sara', name: 'سارة', code: 'AB-0001', gender: 'female' } as const;
export const ALI = { id: 's-ali', name: 'علي', code: 'AB-0002' } as const;

export const WOMAN = { ...ABRAR, id: 't-woman', display_name_ar: 'أبرار' };
export const SECOND = { ...ABRAR, id: 't-second', display_name_ar: 'هدى' };
export const MAN = { ...ABRAR, id: 't-man', display_name_ar: 'عمر', gender: 'male' as const };

export const cardsOf = <T extends object>(over: TeacherCard, ...options: T[]) =>
  options.map((option) => ({ ...option, ...over }));
