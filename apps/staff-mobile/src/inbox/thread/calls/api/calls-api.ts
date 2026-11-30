import { callQueries, callSends } from '@ab/client-core';
import { call } from '@ab/mobile-kit';
import { requestId } from '@/core/lib/http/request-id';

// WhatsApp voice calls (docs/28 §4): routes and queries live in @ab/client-core, as on the web;
// this module binds them to mobile's API client.

export const { callConfigQuery, activeCallsQuery, callListQuery, callPermissionQuery } =
  callQueries(call);

export const callApi = callSends({ call, requestId });
