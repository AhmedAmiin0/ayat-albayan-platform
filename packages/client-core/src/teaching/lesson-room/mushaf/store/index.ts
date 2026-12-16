export { createMushafStore } from './mushaf-store';
export { isShaded, markedWords, markOf, pointedBy } from './mushaf-selectors';
export { useMushafWord } from './use-mushaf-word';
export {
  useMushafLastMark,
  useMushafMarks,
  useMushafPage,
  useMushafStatus,
} from './use-mushaf-status';
export type { MushafSink, MushafStore } from './mushaf-store.types';
export type { MushafStatus } from './mushaf-status.types';
