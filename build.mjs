import { copyFile } from 'node:fs/promises'
import { build } from 'esbuild'
await build({
  entryPoints: ['ui/main.tsx'],
  banner: { css: '/* Café em Família */' },
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2022',
  define: { 'process.env.NODE_ENV': '"production"' },
  loader: { '.woff2': 'dataurl', '.jpg': 'dataurl' },
  outdir: 'dist',
  legalComments: 'eof',
})

await Promise.all([
  copyFile('web/index.html', 'dist/index.html'),
  copyFile('web/demo.js', 'dist/demo.js'),
  copyFile('ui/assets/Manrope-LICENSE.txt', 'dist/Manrope-LICENSE.txt'),
])
