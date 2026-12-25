import { cameraChosen, complete, knownWish, startWish } from './kept';

const PUSH = { direct: true, remember: true };
const FAMILY = { direct: false, remember: true };
const STAFF = { direct: false, remember: false };
const MIC = { mic: true };
const CAM = { mic: false, cam: true };

test.each([
  { name: 'push, nothing kept', entry: PUSH, kept: null, wish: { mic: true, cam: false } },
  { name: 'push, no camera chosen', entry: PUSH, kept: MIC, wish: { mic: true, cam: false } },
  { name: 'push, camera kept on', entry: PUSH, kept: CAM, wish: { mic: true, cam: true } },
  { name: 'not read yet', entry: FAMILY, kept: undefined, wish: { mic: true, cam: false } },
  { name: 'nothing kept', entry: FAMILY, kept: null, wish: { mic: true, cam: true } },
  { name: 'no camera chosen', entry: FAMILY, kept: MIC, wish: { mic: true, cam: true } },
  { name: 'microphone kept off', entry: FAMILY, kept: CAM, wish: CAM },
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
])('an «allow» turns %j into %j', (kept, chosen) => {
  expect(cameraChosen(kept)).toEqual(chosen);
});
