#!/usr/bin/env node
// Regenerates the browser scripts in vendor/ from node_modules.
// Run after upgrading react, react-dom or @babel/standalone: npm run vendor

const fs = require('fs');
const path = require('path');
const esbuild = require('esbuild');

const root = path.join(__dirname, '..');
const vendor = path.join(root, 'vendor');

esbuild.buildSync({
  entryPoints: [path.join(__dirname, 'react-entry.js')],
  outfile: path.join(vendor, 'react.bundle.js'),
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2020',
  define: { 'process.env.NODE_ENV': '"production"' },
  legalComments: 'inline'
});

fs.copyFileSync(
  require.resolve('@babel/standalone/babel.min.js'),
  path.join(vendor, 'babel.min.js')
);

const versions = ['react', 'react-dom', '@babel/standalone']
  .map((name) => name + '@' + require(name + '/package.json').version)
  .join(', ');
console.log('vendor/ rebuilt: ' + versions);
