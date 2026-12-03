/**
 * The « *» after a required label or legend: aria-hidden (aria-required says it to assistive
 * tech), and kept out of the <label> itself so the label text and accessible name stay plain.
 * RequiredLegend explains it.
 */
export function RequiredMark() {
  return (
    <span aria-hidden="true" className="font-semibold text-danger">
      {' *'}
    </span>
  );
}
