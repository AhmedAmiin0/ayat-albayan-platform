/** The phones a books showcase draws: 360 and 390 pt wide, in both directions. */
export const SHOWCASE_PHONES = (['rtl', 'ltr'] as const).flatMap((direction) =>
  [360, 390].map((width) => ({ key: `showcase-${direction}-${width}`, direction, width })),
);
