#!/usr/bin/env node
/**
 * Validate, build, and publish a writing entry from src/content/writing/.
 *
 * Usage:
 *   npm run publish:article -- src/content/writing/my-essay.mdx
 *   npm run publish:article -- my-essay
 *
 * Env:
 *   SKIP_PUSH=1  — commit locally but do not push (optional)
 */

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const WRITING_DIR = join(ROOT, 'src/content/writing');

function usage() {
  console.error(`Usage: npm run publish:article -- <path-or-slug>

Examples:
  npm run publish:article -- src/content/writing/my-essay.mdx
  npm run publish:article -- my-essay
`);
}

function parseArgPath(arg) {
  if (!arg || arg.startsWith('-')) {
    return null;
  }

  let candidate = arg;
  if (!candidate.includes('/') && !candidate.endsWith('.mdx') && !candidate.endsWith('.md')) {
    candidate = join(WRITING_DIR, `${candidate}.mdx`);
  } else if (!isAbsolute(candidate)) {
    candidate = resolve(ROOT, candidate);
  }

  if (!candidate.startsWith(WRITING_DIR)) {
    throw new Error(`Path must be inside ${relative(ROOT, WRITING_DIR)}.`);
  }

  if (!existsSync(candidate)) {
    throw new Error(`File not found: ${relative(ROOT, candidate)}`);
  }

  if (!/\.(md|mdx)$/i.test(candidate)) {
    throw new Error('Writing entries must be .md or .mdx files.');
  }

  return candidate;
}

function unquote(value) {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return trimmed.slice(1, -1);
    }
  }
  return trimmed;
}

function parseFrontmatter(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) {
    throw new Error('Frontmatter block is missing (expected --- at top of file).');
  }

  const block = match[1];
  const data = {};
  let currentList = null;

  for (const rawLine of block.split('\n')) {
    const line = rawLine.replace(/\r$/, '');
    if (!line.trim() || line.trim().startsWith('#')) {
      continue;
    }

    const listItem = line.match(/^\s+-\s+(.+)$/);
    if (listItem && currentList) {
      data[currentList].push(unquote(listItem[1]));
      continue;
    }

    const keyValue = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
    if (!keyValue) {
      continue;
    }

    const [, key, rawValue] = keyValue;
    if (rawValue === '') {
      data[key] = [];
      currentList = key;
      continue;
    }

    currentList = null;
    if (rawValue.startsWith('[')) {
      try {
        data[key] = JSON.parse(rawValue);
        continue;
      } catch {
        // fall through
      }
    }
    data[key] = unquote(rawValue);
  }

  return data;
}

function parseDate(value) {
  if (!value) {
    return null;
  }
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) {
    return null;
  }
  return date;
}

function validateFrontmatter(data) {
  const errors = [];

  const title = typeof data.title === 'string' ? data.title.trim() : '';
  if (!title) {
    errors.push('title');
  }

  const dateValue = data.date ?? data.pubDate;
  if (!parseDate(dateValue)) {
    errors.push('date');
  }

  const summary =
    typeof data.summary === 'string'
      ? data.summary.trim()
      : typeof data.description === 'string'
        ? data.description.trim()
        : '';
  if (!summary) {
    errors.push('summary');
  }

  const readTime =
    typeof data.readTime === 'string'
      ? data.readTime.trim()
      : typeof data.readingTime === 'string'
        ? data.readingTime.trim()
        : '';
  if (!readTime) {
    errors.push('readTime');
  }

  const tags = Array.isArray(data.tags) ? data.tags.filter((tag) => String(tag).trim()) : [];
  if (!tags.length) {
    errors.push('tags (non-empty list)');
  }

  if (errors.length) {
    throw new Error(
      `Frontmatter validation failed. Missing or invalid: ${errors.join(', ')}.\n` +
        'Required fields: title, date, summary, readTime, tags. Legacy aliases pubDate, description, and readingTime are accepted for date, summary, and readTime.',
    );
  }

  return { title, dateValue, summary, readTime, tags };
}

function run(command, args, options = {}) {
  execFileSync(command, args, { cwd: ROOT, stdio: 'inherit', ...options });
}

function hasStagedChanges(relativePath) {
  try {
    execFileSync('git', ['diff', '--cached', '--quiet', '--', relativePath], { cwd: ROOT, stdio: 'ignore' });
    return false;
  } catch {
    return true;
  }
}

function main() {
  const arg = process.argv[2];
  if (!arg) {
    usage();
    process.exit(1);
  }

  const filePath = parseArgPath(arg);
  const relativePath = relative(ROOT, filePath).replace(/\\/g, '/');
  const text = readFileSync(filePath, 'utf8');
  const frontmatter = parseFrontmatter(text);
  const { title } = validateFrontmatter(frontmatter);

  console.log(`Validated ${relativePath}`);
  console.log('Running production build…');
  run('npm', ['run', 'build']);

  console.log('Staging, committing, and pushing…');
  run('git', ['add', '--', relativePath]);

  const commitMessage = `publish: ${title}`;
  const hasChanges = hasStagedChanges(relativePath);
  if (!hasChanges) {
    console.log('No changes to commit for this file.');
    return;
  }

  run('git', ['commit', '-m', commitMessage]);

  if (process.env.SKIP_PUSH === '1' || process.env.SKIP_PUSH === 'true') {
    console.log('SKIP_PUSH set; skipping git push.');
    return;
  }

  run('git', ['push', 'origin', 'main']);
  console.log(`Published ${basename(filePath)} to main.`);
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}