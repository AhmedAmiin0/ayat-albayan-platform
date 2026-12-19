// The parts that load livekit-client (docs/35): an app imports them only where a room opens.
export * from './classroom/room/components/ClassroomRoom';
export * from './classroom/flow/InAppNotice';
export * from './portal/ChildPanel/ChildPanel';
export * from './portal/home/ChildCard/ChildCard';
export * from './portal/lessons/RoomOverlay/RoomOverlay';
export type {
  MarksStudent,
  MushafRoomOptions,
  SaveMarks,
  SaveMarksInput,
} from './classroom/room/mushaf/room/room-mushaf.types';
export type { BookRoomOptions } from './classroom/room/books/room/room-books.types';
