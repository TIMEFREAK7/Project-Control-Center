// PreToolUse: index.html is a build artifact (see CLAUDE.md, Architecture). Edit src/ and run `node build.js`.
const path = require('path');
let raw = '';
process.stdin.on('data', (c) => (raw += c));
process.stdin.on('end', () => {
  let file;
  try { file = JSON.parse(raw.replace(/^﻿/, '')).tool_input.file_path; } catch { process.exit(0); }
  if (!file) process.exit(0);
  const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  if (path.resolve(root, file).toLowerCase() === path.resolve(root, 'index.html').toLowerCase()) {
    console.error('Blocked: index.html is built by build.js. Edit the source in src/ or react/src, then run `node build.js`.');
    process.exit(2);
  }
});
