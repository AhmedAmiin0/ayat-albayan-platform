import { join } from 'node:path';
import type { Locator, Page } from '@playwright/test';
import { expect } from '../../core/fixtures';

/** The two widths every new card, row and dialog is checked at (docs/77 «Text that is cut»). */
export const DEAL_WIDTHS = [1280, 390] as const;

const SHOTS = join(import.meta.dirname, '..', '..', '..', 'screenshots', 'crm-pipeline');

// The e2e workspace has no DOM lib: the shapes the probe reads in the page, declared here.
interface Rect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}
interface Leaf {
  getBoundingClientRect: () => Rect;
  scrollWidth: number;
  clientWidth: number;
  textContent: string | null;
  children: ArrayLike<unknown>;
}
interface Box {
  getBoundingClientRect: () => Rect;
  querySelectorAll: (selector: string) => ArrayLike<Leaf>;
}

/** Text a reader sees cut: a leaf wider than itself, or one that runs past its box's edge. */
function cutTexts(boxes: Box[]): (string | null)[] {
  return boxes.flatMap((box) => {
    const edge = box.getBoundingClientRect();
    const leaves = Array.from(box.querySelectorAll('p, span, h2, h3, button, label, bdi, a'));
    return leaves
      .filter((leaf) => (leaf.textContent ?? '').trim() !== '' && leaf.children.length === 0)
      .filter((leaf) => {
        const r = leaf.getBoundingClientRect();
        const outside = r.left < edge.left - 1 || r.right > edge.right + 1;
        return outside || leaf.scrollWidth > leaf.clientWidth + 1;
      })
      .map((leaf) => leaf.textContent);
  });
}

/** Every box reads whole: no time, count or button label cut, no line sliced by its edge. */
export async function expectWholeText(page: Page, boxes: Locator, width: number): Promise<void> {
  await expect(boxes.first()).toBeVisible();
  expect(await boxes.evaluateAll(cutTexts), `cut text at ${width} px`).toEqual([]);
}

/** A full-page picture of the screen at this width, for the design review. */
export async function savePicture(page: Page, name: string): Promise<void> {
  await page.screenshot({ path: join(SHOTS, `${name}.png`), fullPage: true });
}
