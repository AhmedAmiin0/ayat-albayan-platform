import type { Match } from '@/features/people/students/duplicates/compare';

export interface ProfileFacts {
  guardianMatch: Match | undefined;
  programMatch: Match | undefined;
  teacher: string | undefined;
}
