const stay = () => undefined;

/** A form left while its save is on its way could not say what the answer was. */
export const heldClose = (saving: boolean, onClose: () => void): (() => void) =>
  saving ? stay : onClose;
