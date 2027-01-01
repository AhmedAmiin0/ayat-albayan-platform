# Domain Docs

How the engineering skills should consume this repo's domain documentation when exploring the
codebase. One context: one glossary and one set of decisions for the whole repo.

## Before exploring, read these

- **`GLOSSARY.md`** at the repo root, once it exists. Until then the words are in `CLAUDE.md`
  («Domain vocabulary»).
- **`docs/adr/`**, once it exists: the decisions that touch the area you are about to work in.
- **`docs/03-requirements.md`** and the numbered document of the area (`docs/NN-*.md`): today's
  decisions and business rules are written there. `docs/57-code-quality-rules.md` holds the code rules.

If `GLOSSARY.md` or `docs/adr/` doesn't exist, **proceed silently**: don't flag it and don't suggest
creating it upfront. The `/domain-modeling` skill creates them when a term or a decision is settled.

## Use the glossary's vocabulary

When your output names a domain concept (in an issue title, a refactor proposal, a hypothesis, a test
name), use the term as the glossary defines it, in Arabic UI strings too. Don't drift to synonyms.

If the concept isn't there yet, either the project doesn't use that word (reconsider) or there is a
real gap (note it for `/domain-modeling`).

## Where a new term or decision goes

- A new term: `GLOSSARY.md`. The first one takes over the list in `CLAUDE.md`, which then only points
  to it, so that a word is never defined twice.
- A decision about how the code is built: `docs/adr/NNNN-name.md`.
- A business rule: `docs/03-requirements.md` with its requirement ID, as before.

## Flag conflicts

If your output contradicts a decision, say so rather than silently overriding it:

> _Contradicts ADR-0007 (event-sourced orders), but worth reopening because…_

Only the owner changes a business rule.
