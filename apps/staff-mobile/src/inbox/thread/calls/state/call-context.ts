import { callsReadable, usableCalls, type CallsUi } from '@ab/client-core';
import { createContext, use } from 'react';

export const CallsContext = createContext<CallsUi | null>(null);
/** The calls UI when it is on for this user, else null; the log and entries need only `enabled`. */
export const useCalls = (): CallsUi | null => usableCalls(use(CallsContext));
export const useCallsEnabled = (): boolean => callsReadable(use(CallsContext));
