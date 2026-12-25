import type { GroupPlaces, GroupTeacher, SeatAsk, SeatChild, SeatGroup } from '../seats';

export const WOMAN: GroupTeacher = { gender: 'female', isApproved: true };
export const MAN: GroupTeacher = { gender: 'male', isApproved: true };

const PLACES: GroupPlaces = { least: 3, most: 5, open: 2, held: 0, kept: 0 };

const ASK: SeatAsk = {
  group: { gender: 'girls', ageFrom: 7, ageTo: 9, joinUntil: 3, places: PLACES },
  child: { gender: 'female', age: 8, isSeated: false, hasOffer: false },
  nextLessonNo: 1,
  isNewcomer: true,
  mayPair: true,
  isTeacherApproved: true,
  isStudentBusy: false,
  mixedUntilAge: 0,
};

interface SeatAskBuilder {
  with: (over: Partial<SeatAsk>) => SeatAskBuilder;
  group: (over: Partial<SeatGroup>) => SeatAskBuilder;
  child: (over: Partial<SeatChild>) => SeatAskBuilder;
  places: (over: Partial<GroupPlaces>) => SeatAskBuilder;
  full: () => SeatAskBuilder;
  build: () => SeatAsk;
}

export const somePlaces = (over: Partial<GroupPlaces>): GroupPlaces => ({ ...PLACES, ...over });

function builderOf(ask: SeatAsk): SeatAskBuilder {
  const group = (over: Partial<SeatGroup>) =>
    builderOf({ ...ask, group: { ...ask.group, ...over } });
  const places = (over: Partial<GroupPlaces>) =>
    group({ places: { ...ask.group.places, ...over } });
  return {
    with: (over) => builderOf({ ...ask, ...over }),
    group,
    child: (over) => builderOf({ ...ask, child: { ...ask.child, ...over } }),
    places,
    full: () => places({ open: ask.group.places.most, held: 0, kept: 0 }),
    build: () => ask,
  };
}

/** A girl of 8 who asks for a seat in a girls' group (7 to 9) before its first lesson. */
export const aSeatAsk = (): SeatAskBuilder => builderOf(ASK);
