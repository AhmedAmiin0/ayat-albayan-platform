import type { Locator, Page } from '@playwright/test';
import { z } from 'zod';
import { pictureSchema, type Picture } from './upright-camera.schemas.ts';
import { UPRIGHT_CAMERA_JS } from './upright-camera.script.ts';

// Node side of upright-camera.script.ts: every answer crosses the page boundary and is parsed.

const C = 'window.__camera';

/** Before the first navigation of `page`: it is a phone held upright, with a front and a back. */
export const holdUpright = (page: Page): Promise<unknown> =>
  page.addInitScript({ content: UPRIGHT_CAMERA_JS });

interface CameraPage {
  __camera: { picture: (tile: unknown) => Promise<unknown> };
}

/** How the tile's picture is laid out, once its first frame is there. */
export async function pictureOf(tile: Locator): Promise<Picture> {
  await tile.locator('video').first().waitFor();
  return pictureSchema.parse(
    await tile.evaluate((el) => (globalThis as unknown as CameraPage).__camera.picture(el)),
  );
}

/** The sides asked for so far: `user` is the front camera, `environment` the back one. */
export const askedSides = async (page: Page): Promise<string[]> =>
  z.array(z.string()).parse(await page.evaluate(`${C}.asked()`));

/** Another app holds the camera: each request fails with `name`; null lets go. */
export const holdCamera = (page: Page, name: string | null): Promise<unknown> =>
  page.evaluate(`${C}.hold(${JSON.stringify(name)})`);

/** The page goes behind another app, or comes back. */
export const goAway = (page: Page, hidden: boolean): Promise<unknown> =>
  page.evaluate(`${C}.away(${JSON.stringify(hidden)})`);

/** The system takes the running camera away. */
export const cutCamera = (page: Page): Promise<unknown> => page.evaluate(`${C}.cut()`);
