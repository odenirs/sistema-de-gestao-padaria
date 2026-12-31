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
