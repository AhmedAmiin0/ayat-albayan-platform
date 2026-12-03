import { userKeys, usersClient, type UsersView } from '@ab/client-core';
import { call } from '@ab/mobile-kit';

// users.read lists and opens, users.write does the rest. Every key sits under ['users'], so one
// invalidation reaches them all. The credential in a create or reset answer is shown once: those
// mutations use gcTime 0 and the screens copy it into their own state, never into the cache.
export const USERS_KEY = userKeys.all;
export const USERS_PAGE_SIZE = 20;

export const FIRST_VIEW: UsersView = { q: '', role: '', status: '' };

export const usersApi = usersClient(call);
