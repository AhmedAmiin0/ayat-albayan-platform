// The commands of docs/backups.md, read from the page itself: the check runs what a person would
// type, so the page and the check cannot drift apart.
const RESTORE = '## Restore';
const OLDER = '### An older copy';
const FENCE = /^( *)```sh(?: title="([\w-]+)")?\n([\s\S]*?)^\1```$/gm;

/** The text under a heading, up to the next heading of level 2 or 3; '' without it. */
function sectionOf(markdown, heading) {
  const lines = markdown.split('\n');
  const start = lines.findIndex((line) => line.startsWith(heading));
  if (start < 0) return '';
  const length = lines.slice(start + 1).findIndex((line) => /^#{2,3} /.test(line));
  return lines.slice(start + 1, length < 0 ? undefined : start + 1 + length).join('\n');
}

/** The commands under one heading of the page. */
export function stepsUnder(markdown, heading) {
  const blocks = [...`${sectionOf(markdown, heading)}\n`.matchAll(FENCE)];
  if (blocks.length === 0) throw new Error(`docs/backups.md has no commands under «${heading}»`);
  return blocks.map(([, indent, title, code], i) => ({
    title: title ?? `step ${i + 1}`,
    code: code.replaceAll(new RegExp(`^${indent}`, 'gm'), ''),
  }));
}

/** The steps in order: { title, code }. `older`: as «An older copy» replaces them. */
export function restoreSteps(markdown, { older = false } = {}) {
  const steps = stepsUnder(markdown, RESTORE);
  const replaced = older ? stepsUnder(markdown, OLDER) : [];
  const titles = new Set(steps.map((s) => s.title));
  const unknown = replaced.filter((s) => !titles.has(s.title)).map((s) => s.title);
  if (unknown.length > 0)
    throw new Error(`«${OLDER}» replaces unknown steps: ${unknown.join(', ')}`);
  const byTitle = new Map(replaced.map((s) => [s.title, s]));
  return steps.map((s) => byTitle.get(s.title) ?? s);
}
