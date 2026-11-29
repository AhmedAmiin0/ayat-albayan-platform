import { render, screen } from '@testing-library/react-native';
import { NuqtaGlyph } from './NuqtaGlyph';

const hidden = { includeHiddenElements: true };
const SOLID = '"d":"M8 2.2 13.8 8 8 13.8 2.2 8Z"';
const OUTLINE = '"d":"M8 2.9 13.1 8 8 13.1 2.9 8Z"';
const HALF = '"d":"M2.9 8h10.2L8 13.1Z"';
const STRIKE = '"d":"M2.6 13.4 13.4 2.6"';

const drawn = () => JSON.stringify(screen.toJSON());

test('fill draws one solid rhombus and no outline', async () => {
  await render(<NuqtaGlyph shape="fill" color="#123456" />);
  expect(drawn()).toContain(SOLID);
  expect(drawn()).not.toContain(OUTLINE);
  expect(drawn()).not.toContain(HALF);
  expect(drawn()).not.toContain(STRIKE);
});

test('hollow draws only the outline', async () => {
  await render(<NuqtaGlyph shape="hollow" color="#123456" />);
  expect(drawn()).toContain(OUTLINE);
  expect(drawn()).not.toContain(SOLID);
  expect(drawn()).not.toContain(HALF);
  expect(drawn()).not.toContain(STRIKE);
});

test('half fills the lower half of the outline; struck strikes it through', async () => {
  await render(<NuqtaGlyph shape="half" color="#123456" />);
  expect(drawn()).toContain(OUTLINE);
  expect(drawn()).toContain(HALF);
  await render(<NuqtaGlyph shape="struck" color="#123456" />);
  expect(drawn()).toContain(OUTLINE);
  expect(drawn()).toContain(STRIKE);
});

test('12 pt unless sized, and always hidden from screen readers', async () => {
  await render(<NuqtaGlyph shape="fill" color="#123456" />);
  expect(screen.queryByTestId('nuqta-fill')).toBeNull();
  expect(screen.getByTestId('nuqta-fill', hidden).props.width).toBe(12);
  await render(<NuqtaGlyph shape="fill" color="#123456" size={16} />);
  expect(screen.getByTestId('nuqta-fill', hidden).props.width).toBe(16);
});
