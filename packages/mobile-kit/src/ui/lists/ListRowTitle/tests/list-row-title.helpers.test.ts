import { linkPressStyle } from '../list-row-title.helpers';

test('the linked header dims while pressed', () => {
  expect(linkPressStyle({ pressed: true })).toEqual({
    alignSelf: 'stretch',
    opacity: 0.6,
  });
});

test('the linked header is opaque at rest and fills the row', () => {
  expect(linkPressStyle({ pressed: false })).toEqual({
    alignSelf: 'stretch',
    opacity: 1,
  });
});
