/** Old engines and jsdom ship elements without `scrollIntoView`; there it does nothing. */
export function scrollIntoViewIfAble(node: Element, options: ScrollIntoViewOptions): void {
  if (typeof node.scrollIntoView === 'function') node.scrollIntoView(options);
}
