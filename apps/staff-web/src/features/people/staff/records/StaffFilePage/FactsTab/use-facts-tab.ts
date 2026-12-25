import { usePermissions } from '@ab/web-kit';
import { factsOf } from './facts-tab.helpers';
import type { FactsTabProps } from './FactsTab.types';

export function useFactsTab({ person }: FactsTabProps) {
  const { can } = usePermissions();
  return {
    facts: factsOf(person),
    asksResidence: person.lives_abroad === null,
    teacherId: can('teachers.read') ? person.teacher_id : null,
  };
}
