import type { Box, Picture } from './upright-camera.schemas.ts';

// Where the drawn face is in the camera's own picture, in fractions: from its eyes to its mouth.
const FACE: Box = { x: 0.33, y: 0.37, w: 0.34, h: 0.18 };

/** Where the camera's whole picture lies on the tile: `cover`, centred in its <video>. */
function drawnAt({ video, source }: Picture): Box {
  const scale = Math.max(video.w / source.w, video.h / source.h);
  const [w, h] = [source.w * scale, source.h * scale];
  return { x: video.x + (video.w - w) / 2, y: video.y + (video.h - h) / 2, w, h };
}

const overlap = (a: Box, b: Box): number =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

/** What a viewer sees of an upright picture: fractions of its height, and of the face. */
export interface Seen {
  /** Cut off above and below the tile. */
  above: number;
  below: number;
  /** How much of the face is inside the tile with nothing painted over it. */
  face: number;
}

export function seenOf(picture: Picture): Seen {
  const drawn = drawnAt(picture);
  const face: Box = {
    x: drawn.x + FACE.x * drawn.w,
    y: drawn.y + FACE.y * drawn.h,
    w: FACE.w * drawn.w,
    h: FACE.h * drawn.h,
  };
  const hidden = picture.over.reduce((sum, box) => sum + overlap(face, box), 0);
  return {
    above: Math.max(0, -drawn.y) / drawn.h,
    below: Math.max(0, drawn.y + drawn.h - picture.tile.h) / drawn.h,
    face: Math.max(0, overlap(face, picture.tile) - hidden) / (face.w * face.h),
  };
}

/** The video covers its tile to the edges, and as much is cut above as below. */
export const fillsCentred = (picture: Picture): boolean => {
  const { video, tile } = picture;
  const { above, below } = seenOf(picture);
  const edges = [video.x, video.y, video.w - tile.w, video.h - tile.h];
  return edges.every((gap) => Math.abs(gap) <= 1) && Math.abs(above - below) < 0.01;
};
