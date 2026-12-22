// The lesson room's host powers on the phone (who may be acted on), and the end and reopen offers.
export {
  mayEndForAll,
  mayMuteMic,
  mayRemove,
  mayStopCam,
  muteAllTargets,
  type HostPerson,
} from './room-host';
export { endedInfoOf, endedOffer, msUntil, reopenedIn } from './room-reopen';
export { ENDED_OFFERS, endedOfferSchema, type EndedOffer } from './room-reopen.schemas';
export type { EndedFacts, EndedInfo } from './room-reopen.types';
export { useInstantPassed } from './use-instant-passed';
export { useLessonReopened } from './use-lesson-reopened';
