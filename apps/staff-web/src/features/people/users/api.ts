import { userCalls, userKeys, usersClient, type UsersView } from '@ab/client-core';
import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import { call } from '@ab/web-kit';

// users.read lists and opens, users.write does the rest.
export const USERS_KEY = userKeys.all;
export const USERS_PAGE_SIZE = 20;

/** The list's filters and the web's page (the table pages by hand). */
export type UsersPageView = UsersView & { page: number };

const users = userCalls(call);

export const userListQuery = (view: UsersPageView) =>
  queryOptions({
    queryKey: userKeys.list(view),
    queryFn: () => {
      const { page, q, role, status } = view;
      return users.list({ page, pageSize: USERS_PAGE_SIZE, q, role, status });
    },
    placeholderData: keepPreviousData,
  });

// The credential in a create or reset answer is shown once: those mutations use gcTime 0 and the
// dialogs copy it into their own state, never into the query cache.
export const usersApi = usersClient(call);
