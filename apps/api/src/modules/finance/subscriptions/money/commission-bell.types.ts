export interface Earned {
  id: string;
  assistant_id: string;
  amount: number;
  currency: string;
  student: { code: string | null; name: string } | null;
}
