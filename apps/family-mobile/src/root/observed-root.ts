import { reportCrashesWith } from '@ab/mobile-kit';
import { Observe, ObserveRoot } from 'expo-observe';
import { FamilyRootLayout } from './FamilyRootLayout';

/**
 * Every dynamic segment (app/<route>/[id]) and query param (?student=&rec=&direct=&m=&s=) of the
 * app's routes: route timings keep the route name, and no student, lesson, meeting, report or chat
 * id leaves the phone in a param or url.
 */
const ROUTE_PARAMS = ['id', 'student', 'rec', 'direct', 'm', 's'];

// At module scope: the router integration must be on before the first screen mounts. Nothing is
// sent from the family app (children use it, and the store's data safety form and the privacy
// page declare no diagnostics): the native side persists the switch and checks it before any
// dispatch, foreground or background.
Observe.configure({
  dispatchingEnabled: false,
  integrations: { 'expo-router': { filteredParams: ROUTE_PARAMS } },
});
// A render error the crash screen catches never reaches the global handler Observe reads.
reportCrashesWith((error) => Observe.reportError(error));

/** The root layout measured locally by EAS Observe; dispatching is off (see configure above). */
export const ObservedRootLayout = ObserveRoot.wrap(FamilyRootLayout);
