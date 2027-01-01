import { teachersForQuery, type TaughtChild } from '@ab/client-core';
import { call } from '@ab/web-kit';
import { useQuery } from '@tanstack/react-query';

/** Who may teach this child (R-OPEN-01); without one, every active teacher. */
export const useTeachersFor = (child: TaughtChild = {}, enabled = true) =>
  useQuery({ ...teachersForQuery(call, child), enabled });
