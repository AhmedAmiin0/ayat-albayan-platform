export interface CurrencyFieldProps {
  /** The package's own currency: another one is converted by the API. */
  packageCurrency: string;
  value: string;
  onChange: (currency: string) => void;
}
