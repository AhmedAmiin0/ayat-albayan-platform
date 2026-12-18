import type { PageBand, PageBox, PageRing } from '@ab/client-core/books';

export interface PageLayerProps {
  /** The page image's own size in pixels, the layer's viewBox. */
  box: PageBox;
  rings: PageRing[];
  bands: PageBand[];
}
