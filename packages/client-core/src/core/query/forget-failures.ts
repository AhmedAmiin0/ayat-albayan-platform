interface Failable {
  isError: boolean;
  reset: () => void;
}

/** Before a new action: the older failures leave the screen. One still on its way stays. */
export const forgetFailures = (...mutations: readonly Failable[]): void =>
  mutations.filter((mutation) => mutation.isError).forEach((mutation) => mutation.reset());
