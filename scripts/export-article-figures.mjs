#!/usr/bin/env node
/**
 * Write light-theme SVG masters and high-resolution PNGs for Substack.
 * PNGs stay in docs/publish/figures and are not part of the website bundle.
 */

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  renderContextInfrastructure,
  renderContinuum,
  renderCostOfCare,
} from '../src/components/diagrams/article-figures.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'docs/publish/figures');

const figures = [
  ['interoperability-continuum', renderContinuum, 'continuum'],
  ['cost-of-care-context', renderCostOfCare, 'cost-of-care'],
  ['context-infrastructure', renderContextInfrastructure, 'context-infrastructure'],
];

const fontDir = '/tmp/sacharya-figure-fonts';
const fontFiles = {
  regular: join(fontDir, 'Inter-Regular.ttf'),
  medium: join(fontDir, 'Inter-Medium.ttf'),
  mono: join(fontDir, 'JetBrainsMono-Medium.ttf'),
};
const fontSources = {
  regular: 'https://cdn.jsdelivr.net/fontsource/fonts/inter@5.2.8/latin-400-normal.ttf',
  medium: 'https://cdn.jsdelivr.net/fontsource/fonts/inter@5.2.8/latin-500-normal.ttf',
  mono: 'https://cdn.jsdelivr.net/fontsource/fonts/jetbrains-mono@5.2.8/latin-500-normal.ttf',
};

mkdirSync(fontDir, { recursive: true });
for (const [key, file] of Object.entries(fontFiles)) {
  if (existsSync(file)) continue;
  const result = spawnSync('curl', ['-fsSL', '-o', file, fontSources[key]], { stdio: 'inherit' });
  if (result.status !== 0) {
    console.warn(`Could not download ${key}. PNG export will use fallback fonts.`);
  }
}

function withExportFonts(svg) {
  if (!Object.values(fontFiles).every((file) => existsSync(file))) return svg;
  const style = `<defs><style><![CDATA[
@font-face { font-family: Inter; font-weight: 400; src: url("${fontFiles.regular}"); }
@font-face { font-family: Inter; font-weight: 500; src: url("${fontFiles.medium}"); }
@font-face { font-family: "JetBrains Mono"; font-weight: 500; src: url("${fontFiles.mono}"); }
]]></style></defs>`;
  return svg.replace('text-rendering="geometricPrecision">', `text-rendering="geometricPrecision">${style}`);
}

mkdirSync(outDir, { recursive: true });

for (const [name, render, id] of figures) {
  const svg = render({
    palette: 'light',
    standalone: true,
    titleId: `${id}-title`,
    descId: `${id}-desc`,
  });
  const svgPath = join(outDir, `${name}.svg`);
  const pngPath = join(outDir, `${name}.png`);
  const renderPath = join(outDir, `.${name}.export.svg`);
  writeFileSync(svgPath, svg);
  writeFileSync(renderPath, withExportFonts(svg));
  const result = spawnSync(
    'rsvg-convert',
    ['-w', '2000', '--background-color', 'white', '-o', pngPath, renderPath],
    { stdio: 'inherit' },
  );
  rmSync(renderPath, { force: true });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
  console.log(`Wrote ${pngPath}`);
}
