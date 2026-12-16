// A CLI: console is its output; the screenshot script drives a browser for a person to look at.
export default {
  react: false,
  blocks: [{ ignores: ['screens/out/**'] }, { rules: { 'no-console': 'off' } }],
};
