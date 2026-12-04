import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { backWithin } from '@/core/nav/back-within';
import { inTree, useTreeBase } from '@/core/nav/tree-base';
import { useCourseView } from '@/sales-course/hooks/use-course-view';
import { shownRefusal, transferAction } from './course-screen.helpers';

type Params = Partial<Record<'studentId' | 'phone' | 'subscriptionId', string>>;

export function useCourseScreen() {
  const params = useLocalSearchParams<Params>();
  const { course, view, block } = useCourseView(params.studentId ?? '');
  const base = useTreeBase();
  const [changing, setChanging] = useState(false);
  const current = view?.current ?? null;
  const change = current ? { course: current, open: () => setChanging(true) } : undefined;
  return {
    course,
    view,
    block,
    current,
    changing,
    change,
    stopChanging: () => setChanging(false),
    leave: () => backWithin(inTree(base, '/inbox')),
    transfer: transferAction(base, params),
    refusal: shownRefusal(change !== undefined, block),
    missing: !params.studentId,
  };
}
