import { chatSearchPages, inboxSearchCalls } from '@ab/client-core';
import { infiniteQueryOptions } from '@tanstack/react-query';
import { call } from '@ab/web-kit';

const searches = inboxSearchCalls(call);

export const chatSearchQuery = (phone: string, q: string) =>
  infiniteQueryOptions(chatSearchPages(phone, q, searches));
