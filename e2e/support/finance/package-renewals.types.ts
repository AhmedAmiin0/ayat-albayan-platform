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
}

export interface RenewalNote {
  state: string;
  why: string | null;
  found: string;
}
