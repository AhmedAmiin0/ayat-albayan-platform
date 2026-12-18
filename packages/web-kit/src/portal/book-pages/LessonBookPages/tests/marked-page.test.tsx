import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { MARKED_LINE, markedBookPage } from '@ab/web-kit/portal/book-pages/book-pages.fixtures';
import { MarkedPage } from '@ab/web-kit/portal/book-pages/LessonBookPages/MarkedPage';

const show = (page = markedBookPage()) =>
  render(
    <ul>
      <MarkedPage page={page} />
    </ul>,
  );

const num = (el: Element, name: string): number => Number(el.getAttribute(name));

describe('one marked page of the later view (docs/78 artboard 5)', () => {
  it('draws the layer in the image’s own pixels, on the always-light page', () => {
    show();
    const layer = screen.getByTestId('marked-page-layer');
    expect(layer.getAttribute('viewBox')).toBe('0 0 1000 2000');
    expect(layer.getAttribute('aria-hidden')).toBe('true');
    expect(layer.parentElement?.getAttribute('data-theme')).toBe('light');
    expect(layer.parentElement?.style.aspectRatio).toBe('1000 / 2000');
  });

  it('puts a band at its top-left corner and size, in shares of the width and height', () => {
    show();
    const [band] = screen.getAllByTestId('marked-band');
    expect(band?.getAttribute('data-color')).toBe('pink');
    expect(num(band ?? document.body, 'x')).toBeCloseTo(100);
    expect(num(band ?? document.body, 'y')).toBeCloseTo(800);
    expect(num(band ?? document.body, 'width')).toBeCloseTo(600);
    expect(num(band ?? document.body, 'height')).toBeCloseTo(100);
  });

  it('puts each ring at its centre, a note dotted and a mistake solid', () => {
    show();
    const rings = screen.getAllByTestId('marked-ring');
    expect(rings.map((r) => r.getAttribute('data-kind'))).toEqual(['mistake', 'note']);
    const [mistake, note] = rings;
    expect(num(mistake ?? document.body, 'cx')).toBeCloseTo(500);
    expect(num(mistake ?? document.body, 'cy')).toBeCloseTo(500);
    expect(mistake?.getAttribute('stroke-dasharray')).toBeNull();
    expect(num(note ?? document.body, 'cx')).toBeCloseTo(200);
    expect(num(note ?? document.body, 'cy')).toBeCloseTo(1500);
    expect(note?.getAttribute('stroke-dasharray')).toBe('1.5 4');
  });

  it('lists what the teacher marked as one line, which is also the image’s alt text', () => {
    show();
    expect(screen.getByText(t.bookPages.marked)).toBeTruthy();
    expect(screen.getByText(MARKED_LINE)).toBeTruthy();
    const image = screen.getByRole('img', { name: MARKED_LINE });
    expect(image.getAttribute('src')).toBe('https://files.example/books/14.jpg');
  });

  it('a page with bands only: no ring, the count alone', () => {
    const band = markedBookPage().marks.filter((m) => m.kind === 'highlight');
    show(markedBookPage({ marks: band }));
    expect(screen.queryAllByTestId('marked-ring')).toHaveLength(0);
    expect(screen.getAllByTestId('marked-band')).toHaveLength(1);
    expect(screen.getByText('نور البيان، صفحة 14: تظليل 1')).toBeTruthy();
  });
});
