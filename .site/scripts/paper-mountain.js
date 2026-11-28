'use strict';

const path = require('node:path');
const fs = require('node:fs/promises');
const { build } = require('esbuild');

hexo.extend.generator.register('paper-mountain', async function () {
  const archive = path.resolve(this.base_dir, '../docs/history/2026-11-28-paper-mountain');
  const license = await fs.readFile(path.join(this.base_dir, 'node_modules/preact/LICENSE'), 'utf8');
  const bundle = await build({
    entryPoints: [path.join(archive, 'viewer.tsx')],
    nodePaths: [path.join(this.base_dir, 'node_modules')],
    jsx: 'automatic',
    jsxImportSource: 'preact',
    bundle: true,
    format: 'esm',
    minify: true,
    banner: { js: '/*! Preact\n' + license.trim() + '\n*/' },
    write: false,
  });
  return { path: 'js/paper-mountain.js', data: bundle.outputFiles[0].text };
});
