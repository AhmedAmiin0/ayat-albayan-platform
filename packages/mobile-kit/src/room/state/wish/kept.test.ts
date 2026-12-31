import { cameraChosen, choiceAt, complete, knownWish, startWish } from './kept';

const PUSH = { direct: true, remember: true };
const FAMILY = { direct: false, remember: true };
const STAFF = { direct: false, remember: false };
const MIC = { mic: true };
const CAM = { mic: false, cam: true };
const OFF = { mic: false, cam: false };
const NO_CAM = { cam: false };

test.each([
  { name: 'push, nothing kept', entry: PUSH, kept: null, wish: { mic: true, cam: false } },
  { name: 'push, no camera chosen', entry: PUSH, kept: MIC, wish: { mic: true, cam: false } },
  { name: 'push, camera kept on', entry: PUSH, kept: CAM, wish: { mic: true, cam: true } },
  { name: 'not read yet', entry: FAMILY, kept: undefined, wish: { mic: true, cam: false } },
  { name: 'nothing kept', entry: FAMILY, kept: null, wish: { mic: true, cam: true } },
  { name: 'no camera chosen', entry: FAMILY, kept: MIC, wish: { mic: true, cam: true } },
  { name: 'microphone kept off', entry: FAMILY, kept: CAM, wish: CAM },
  { name: 'no microphone chosen', entry: FAMILY, kept: NO_CAM, wish: { mic: true, cam: false } },
  {
    name: 'push, no microphone chosen',
    entry: PUSH,
    kept: NO_CAM,
    wish: { mic: true, cam: false },
  },
  { name: 'staff, whatever is kept', entry: STAFF, kept: CAM, wish: { mic: true, cam: true } },
])('the first wish: $name', ({ entry, kept, wish }) => {
  expect(startWish(entry, kept)).toEqual(wish);
});

test('going in unasked takes what was pressed, else kept, and no camera without either', () => {
  const wanted = { mic: true, cam: true };
  expect(knownWish(wanted, {}, MIC)).toEqual({ mic: true, cam: false });
  expect(knownWish(wanted, {}, CAM)).toEqual(wanted);
  expect(knownWish(wanted, { cam: true }, MIC)).toEqual(wanted);
});

test.each([
  [undefined, true, false],
  [null, true, false],
  [{ mic: true }, true, false],
  [{ mic: true }, false, true],
  [{ mic: true, cam: false }, true, true],
  [{ mic: false, cam: false }, true, true],
  [{ cam: true }, true, false],
  [{ cam: false }, false, false],
])('kept %j, camera allowed %s: nothing left to ask is %s', (kept, allowed, done) => {
  expect(complete(kept, allowed)).toBe(done);
});

test.each([
  [undefined, undefined],
  [null, null],
  [{ mic: true }, { mic: true, cam: true }],
  [
    { mic: true, cam: false },
    { mic: true, cam: false },
  ],
  [{ cam: false }, { cam: false }],
  [{}, { cam: true }],
])('an «allow» turns %j into %j', (kept, chosen) => {
  expect(cameraChosen(kept)).toEqual(chosen);
});

test.each([
  {
    name: 'both shown on',
    entry: FAMILY,
    kept: null,
    shown: true,
    keeps: { mic: true, cam: true },
  },
  { name: 'camera refused', entry: FAMILY, kept: null, shown: false, keeps: MIC },
  { name: 'kept on, refused now', entry: FAMILY, kept: CAM, shown: false, keeps: CAM },
  { name: 'push, microphone kept off', entry: PUSH, kept: CAM, shown: false, keeps: CAM },
  { name: 'kept off, on inside', entry: FAMILY, kept: OFF, shown: true, keeps: OFF },
  {
    name: 'no microphone chosen',
    entry: FAMILY,
    kept: NO_CAM,
    shown: false,
    keeps: { mic: true, cam: false },
  },
  {
    name: 'staff, shown on',
    entry: STAFF,
    kept: { mic: true, cam: false },
    shown: true,
    keeps: { mic: true, cam: true },
  },
  {
    name: 'staff, refused',
    entry: STAFF,
    kept: { mic: true, cam: false },
    shown: false,
    keeps: { mic: true, cam: false },
  },
])('joined with nothing pressed before: $name', ({ entry, kept, shown, keeps }) => {
  expect(choiceAt({ entry, kept, chosen: {}, camShown: shown })).toEqual(keeps);
});

test('what was pressed in the preview is kept, also a camera the phone refuses', () => {
  const at = { entry: FAMILY, kept: OFF, camShown: false };
  expect(choiceAt({ ...at, chosen: { mic: true, cam: true } })).toEqual({ mic: true, cam: true });
});
