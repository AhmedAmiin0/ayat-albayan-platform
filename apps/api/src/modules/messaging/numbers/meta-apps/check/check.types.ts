/** One Graph call's target: the base, the app's version and the token it runs with. */
export interface GraphTarget {
  base: string;
  version: string;
  /** Holds a secret: never log it. */
  token: string;
}

export interface PhoneTarget extends GraphTarget {
  phoneNumberId: string;
}

export interface PhoneStatus {
  status: string | null;
  quality_rating: string | null;
}
