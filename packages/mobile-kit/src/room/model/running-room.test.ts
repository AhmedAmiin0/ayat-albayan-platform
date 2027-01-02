import { roomHeld } from '@ab/client-core';
import { backToRunningRoom, holdRoom, popsOf, screensAbove } from './running-room';

test('with no room open the caller opens one', () => {
  expect(backToRunningRoom()).toBe(false);
});

test('an open room is returned to instead of opening a second one', () => {
  const back = jest.fn(() => true);
  const release = holdRoom(back);
  expect(backToRunningRoom()).toBe(true);
  expect(back).toHaveBeenCalledTimes(1);
  release();
  expect(backToRunningRoom()).toBe(false);
});

test('a room whose route is already gone lets the caller open one', () => {
  const release = holdRoom(() => false);
  expect(backToRunningRoom()).toBe(false);
  release();
});

test('an older release never drops the room held after it', () => {
  const first = holdRoom(() => true);
  const second = holdRoom(() => true);
  first();
  expect(backToRunningRoom()).toBe(true);
  second();
  expect(backToRunningRoom()).toBe(false);
});

const stack = { index: 2, routes: [{ key: 'tabs' }, { key: 'room' }, { key: 'chat' }] };

test('counts the screens stacked above the room', () => {
  expect(screensAbove(stack, 'room')).toBe(1);
  expect(screensAbove(stack, 'chat')).toBe(0);
  expect(screensAbove(stack, 'gone')).toBeNull();
});

test.each([
  { above: 3, ownFirst: false, pops: [3] },
  { above: 3, ownFirst: true, pops: [1, 2] },
  { above: 1, ownFirst: true, pops: [1] },
  { above: 0, ownFirst: true, pops: [] },
  { above: 0, ownFirst: false, pops: [] },
])('$above above, the front one first $ownFirst: closed by $pops', ({ above, ownFirst, pops }) => {
  expect(popsOf(above, ownFirst)).toEqual(pops);
});

test('the chat knows while a room is open, until the last one closes', () => {
  const held = () => roomHeld.getState().held;
  expect(held()).toBe(false);
  const first = holdRoom(() => true);
  const second = holdRoom(() => true);
  first();
  expect(held()).toBe(true);
  second();
  expect(held()).toBe(false);
});
