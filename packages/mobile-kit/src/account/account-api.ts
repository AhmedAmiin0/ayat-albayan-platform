import { accountCalls } from '@ab/client-core';
import { call } from '../lib/http/api';

export const { changePassword } = accountCalls(call);
