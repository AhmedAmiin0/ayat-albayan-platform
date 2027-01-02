type Frame = [x: number, y: number, width: number, height: number];
interface NativeView {
  measureLayout: (relativeTo: unknown, placed: (...frame: Frame) => void) => void;
}
/** FlashList's own measuring functions, as far as jest stands in for the phone under them. */
interface Measures {
  measureParentSize: (list: NativeView) => unknown;
  measureFirstChildLayout: (rows: NativeView, list: NativeView) => unknown;
  measureItemLayout: (row: NativeView, old: unknown) => unknown;
}

const place = { above: 0, row: 100 };

/** What stands over the list in its screen (title, search, chips) and how tall its rows are. */
export function listPlace(next: Partial<typeof place>): void {
  Object.assign(place, next);
}

const viewOf = (frame: () => Frame): NativeView => ({
  measureLayout: (_relativeTo, placed) => placed(...frame()),
});

// FlashList measures the list against ITSELF, and React Native then answers with its frame in its
// PARENT, not 0 (LayoutableShadowNode::computeLayoutMetricsFromRoot): `above` is that y.
const list = viewOf(() => [0, place.above, 400, 900]);
const rows = viewOf(() => [0, 0, 400, 900]);
const row = viewOf(() => [0, 0, 100, place.row]);

/** The library's own measuring code over a 400 × 900 list (jest itself lays nothing out). */
export const listMeasures = <M extends Measures>(actual: M) => ({
  ...actual,
  measureParentSize: () => actual.measureParentSize(list),
  measureFirstChildLayout: () => actual.measureFirstChildLayout(rows, list),
  measureItemLayout: (_row: unknown, old: unknown) => actual.measureItemLayout(row, old),
});
