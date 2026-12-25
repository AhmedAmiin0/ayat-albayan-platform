import type { Locator, Page } from '@playwright/test';
import { expect } from '../core/fixtures';

const WIDTHS = [1280, 390] as const;

// The e2e workspace has no DOM lib: the shapes the probe reads in the page, declared here.
interface Rect {
  left: number;
  right: number;
  bottom: number;
}
interface Line {
  getBoundingClientRect: () => Rect;
  scrollWidth: number;
  clientWidth: number;
  textContent: string | null;
}
interface Block extends Line {
  children: ArrayLike<Line>;
}

/** The lines a reader sees cut: sliced by the block's edge, or a time ending in an ellipsis. */
function cutLines(blocks: Block[]): (string | null)[] {
  return blocks.flatMap((block) => {
    const box = block.getBoundingClientRect();
    const lines = Array.from(block.children);
    const sliced = lines.filter((line) => {
      const r = line.getBoundingClientRect();
      const beside = r.right <= box.left || r.left >= box.right;
      return !beside && r.bottom > box.bottom + 0.5;
    });
    const time = lines.slice(0, 1).filter((line) => line.scrollWidth > line.clientWidth);
    return [...sliced, ...time].map((line) => line.textContent);
  });
}

/** Every lesson of the week calendar reads whole at desktop and phone width, back at 1280 after. */
export async function expectWholeLines(page: Page, week: Locator): Promise<void> {
  const blocks = week.locator('button:has([data-glyph])');
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    expect(await blocks.evaluateAll(cutLines), `cut lines at ${width} px`).toEqual([]);
  }
  await page.setViewportSize({ width: WIDTHS[0], height: 900 });
}
