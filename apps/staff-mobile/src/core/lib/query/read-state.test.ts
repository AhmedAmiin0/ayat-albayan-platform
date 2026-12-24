import { ApiError } from '@ab/client-core';
import { readStateOf } from './read-state';

const waiting = { data: undefined, error: null, isPaused: false };

test('a part that is off says so, whatever the cache still holds', () => {
  expect(readStateOf(false, waiting)).toBe('off');
  expect(readStateOf(false, { ...waiting, data: { papers: [] } })).toBe('off');
});

test('the server says the part went off after the screen opened', () => {
  const error = new ApiError(404, { code: 'hr_part_off' });
  expect(readStateOf(true, { ...waiting, data: {}, error })).toBe('off');
});

test('any other 404 replaces the cached copy: it is gone, or not ours', () => {
  const error = new ApiError(404, { code: 'not_found' });
  expect(readStateOf(true, { ...waiting, data: {}, error })).toBe('missing');
});

test('nothing yet: loading, or failed once the answer is an error', () => {
  expect(readStateOf(true, waiting)).toBe('loading');
  expect(readStateOf(true, { ...waiting, error: new ApiError(500) })).toBe('failed');
});

test('a first read the phone holds back while offline is failed, not an endless wait', () => {
  expect(readStateOf(true, { ...waiting, isPaused: true })).toBe('failed');
});

test('null once there is something to show, also when a later read fails', () => {
  expect(readStateOf(true, { ...waiting, data: {} })).toBeNull();
  const offline = { ...waiting, data: {}, error: new TypeError('Network request failed') };
  expect(readStateOf(true, offline)).toBeNull();
});
