import { avatarA11y, shownPhoto } from '../avatar.helpers';

describe('shownPhoto', () => {
  it.each([
    [undefined, null, null],
    [null, null, null],
    ['', null, null],
    ['a.jpg', null, 'a.jpg'],
    ['a.jpg', 'a.jpg', null],
    ['b.jpg', 'a.jpg', 'b.jpg'],
  ] as const)('src %p after failed %p shows %p', (src, failed, want) => {
    expect(shownPhoto(src, failed)).toBe(want);
  });
});

describe('avatarA11y', () => {
  it('names the image by the person', () => {
    expect(avatarA11y('Sara', false)).toEqual({
      accessible: true,
      accessibilityRole: 'image',
      accessibilityLabel: 'Sara',
    });
  });

  it('hides a decorative avatar and what it holds', () => {
    expect(avatarA11y('Sara', true)).toEqual({
      accessibilityElementsHidden: true,
      importantForAccessibility: 'no-hide-descendants',
    });
  });
});
