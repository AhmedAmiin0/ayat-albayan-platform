/** A form's setter of one field; a change also clears the problem shown. */
export const fieldSetter =
  <V extends object>(setValues: (next: (values: V) => V) => void, clearProblem: () => void) =>
  <K extends keyof V>(key: K, value: V[K]): void => {
    clearProblem();
    setValues((values) => ({ ...values, [key]: value }));
  };
