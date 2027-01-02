export interface FinishedPackage {
  child: string;
  sub: string;
}

export interface PackageCase {
  price?: number;
  /** Lessons of the package; two of them are held. */
  total?: number;
  status?: string;
  cancelKind?: 'stopped' | null;
  usedAtStop?: number | null;
  /** Days from today to the first of the two held lessons; the second is two days later. */
  heldFrom?: number;
}

export interface RenewalNote {
  state: string;
  why: string | null;
  found: string;
}
