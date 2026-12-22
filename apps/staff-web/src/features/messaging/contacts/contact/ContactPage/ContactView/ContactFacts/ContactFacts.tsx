import type { ContactFactsProps } from './ContactFacts.types';

/** What the contact is and where it stands, as quiet chips under the name. */
export function ContactFacts({ facts }: ContactFactsProps) {
  return (
    <p className="flex flex-wrap gap-1.5">
      {facts.map((fact) => (
        <span key={fact} className="rounded-full bg-sunk px-2.5 py-0.5 text-xs text-ink-2">
          {fact}
        </span>
      ))}
    </p>
  );
}
