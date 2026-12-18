import { render, screen } from '@testing-library/react-native';
import { aBookPage, MARKED_LINE } from '../../testing';
import { MarkedPage } from '../MarkedPage';

const hidden = { includeHiddenElements: true };
const mark = (id: string) => screen.getByTestId(id, hidden);

test('the page image at its own proportions, named by its marks line', async () => {
  await render(<MarkedPage page={aBookPage().build()} />);
  const image = screen.getByLabelText(MARKED_LINE);
  expect(image).toHaveProp('source', { uri: 'https://files.example/books/14.jpg' });
  expect(screen.getByTestId('marked-page')).toHaveStyle({ aspectRatio: 0.5, direction: 'ltr' });
});

test('a band sits at its 0–1 spot in page pixels, translucent', async () => {
  await render(<MarkedPage page={aBookPage().build()} />);
  const band = mark('marked-page-band-pink');
  expect(band.props).toMatchObject({ x: 100, y: 800, width: 600, height: 100, fillOpacity: 0.35 });
});

test('each ring sits at its centre, its radius a part of the page width', async () => {
  await render(<MarkedPage page={aBookPage().build()} />);
  expect(mark('marked-page-ring-mistake').props).toMatchObject({ cx: 500, cy: 500, r: 25 });
  expect(mark('marked-page-ring-tajweed').props).toMatchObject({ cx: 300, cy: 1000 });
  expect(mark('marked-page-ring-note').props).toMatchObject({ cx: 200, cy: 1500 });
});

test('a page with only bands draws no ring, and its line counts the highlight', async () => {
  const band = { id: 'c1', kind: 'highlight', x: 0, y: 0.5, w: 1, h: 0.1, color: 'green' } as const;
  await render(
    <MarkedPage
      page={aBookPage()
        .with({ marks: [band] })
        .build()}
    />,
  );
  expect(screen.queryByTestId('marked-page-ring-mistake', hidden)).toBeNull();
  expect(mark('marked-page-band-green').props).toMatchObject({ y: 1000, height: 200 });
  expect(screen.getByLabelText('نور البيان، صفحة 14: تظليل 1')).toBeTruthy();
});
