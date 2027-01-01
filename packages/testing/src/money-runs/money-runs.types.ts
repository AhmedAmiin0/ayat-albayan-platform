/** One thing that happens to a payment form, its person or its server. */
export interface Step {
  kind:
    | 'press'
    | 'pressTwice'
    | 'answered'
    | 'answeredAndPressed'
    | 'lost'
    | 'neverArrives'
    | 'arrivesLater'
    | 'lateOnesArrive'
    | 'close'
    | 'open'
    | 'enter'
    | 'colleague'
    | 'readsFail'
    | 'read'
    | 'anHour';
  /** What is entered, or what a colleague pays. */
  amount?: number;
}

export interface Answer {
  amount: number;
  replayed: boolean;
}

export interface Sent {
  id: string;
  amount: number;
  /** What the person wanted with it, and the open form that sent it. */
  wish: number;
  form: number;
}

/** What a form tells of an answer. */
export interface Told {
  said: 'recorded' | 'earlier';
  /** The id it was said of, where the form can name it. */
  id?: string;
}

/** The server as a form reaches it. */
export interface FormLine {
  send: (id: string, amount: number) => Promise<Answer>;
  /** What is paid, as it was last read. */
  paid: () => number;
  /** That sum was read after all that the app knows to have happened. */
  isFresh: () => boolean;
  /** Reads what is paid now; without an answer while the sums can not be read. */
  read: () => Promise<number>;
}

/** A form under test, as a person uses it. Nothing is drawn before `settle`. */
export interface FormDriver {
  /** False when it can not be opened as things are. */
  open: () => Promise<boolean>;
  close: () => Promise<void>;
  /** Types the amount when another one stands there and it can be typed. */
  enter: (amount: number) => Promise<void>;
  /** Presses the button as it is drawn, when it is on. */
  press: () => void;
  settle: () => Promise<void>;
  /** An hour passes for the app. */
  anHour: () => Promise<void>;
  /** What the form has told since the last call. */
  told: () => Told[];
}
