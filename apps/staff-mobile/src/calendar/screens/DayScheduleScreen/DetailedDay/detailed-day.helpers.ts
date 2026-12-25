import type { DetailedDayProps } from './DetailedDay.types';

/** One section per teacher with that teacher's day; a pull or a retry reads the week again. */
export const detailedDay = (s: DetailedDayProps['s']) => ({
  sections: s.agendas.map((a) => ({ key: a.teacher.id, agenda: a, data: a.items })),
  refresh: () => void s.overview.refetch(),
});
