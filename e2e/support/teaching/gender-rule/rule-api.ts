import type { BookingResult, BookingTeacherOption } from '@ab/schedule';
import type { GenderRuleSave, GenderRuleView } from '@ab/settings';
import type { StudentListPageView } from '@ab/shared';
import type { APIRequestContext } from '@playwright/test';
import { call, type Reply } from '../../sales/assistant-api';

type ListedTeacher = Pick<BookingTeacherOption, 'id' | 'current_man'>;
type Answer<T> = Reply<T & { code?: string }>;
export const coded = ({ status, body }: Answer<object>) => [status, body.code];

/** What the spec asks the API as the admin. */
export function ruleApi(request: APIRequestContext, token: string) {
  const ask = <T>(method: 'GET' | 'POST' | 'PUT' | 'PATCH', path: string, body?: object) =>
    call<T & { code?: string }>(request, { token, method, path, ...(body ? { body } : {}) });
  return {
    rule: () => ask<GenderRuleView>('GET', '/settings/gender-rule'),
    save: (body: Partial<GenderRuleSave>) =>
      ask<GenderRuleView>('PUT', '/settings/gender-rule', body),
    waiting: () => ask<StudentListPageView>('GET', '/students?woman=needed&pageSize=100'),
    teachersOf: (studentId: string) =>
      ask<{ id: string }[]>('GET', `/students/teacher-options?studentId=${studentId}`),
    toBook: (studentId: string) =>
      ask<ListedTeacher[]>('GET', `/booking/teachers?studentId=${studentId}`),
    salesToBook: (studentId: string) =>
      ask<ListedTeacher[]>('GET', `/sales/booking/teachers?studentId=${studentId}`),
    salesBook: (body: object) => ask<BookingResult>('POST', '/sales/booking', body),
    check: (body: object) => ask<object>('POST', '/booking/check', body),
    book: (body: object) => ask<BookingResult>('POST', '/booking', body),
    patch: (path: string, body: object) => ask<object>('PATCH', path, body),
    post: (path: string, body: object) => ask<object>('POST', path, body),
  };
}
