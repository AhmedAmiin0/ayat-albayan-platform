/** A tile's press: the sheet closes first, then the app's picker opens. */
export const closeThen = (onClose: () => void, action: () => void) => () => {
  onClose();
  action();
};
