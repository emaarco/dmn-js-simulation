import { cpSync, mkdirSync, rmSync } from 'node:fs'
import resolve from '@rollup/plugin-node-resolve'
import typescript from '@rollup/plugin-typescript'
import { dts } from 'rollup-plugin-dts'

/**
 * Bundle the library to ESM + CJS, its type declarations to one file per format,
 * and copy the stylesheet to `dist/assets/` (consumers import it by path — the
 * bpmn.io convention).
 *
 * dmn-js / diagram-js / table-js and **inferno** stay external: they are provided
 * by the host dmn-js modeler, and bundling a second inferno would break rendering
 * into dmn-js's component tree. `inferno-create-element` (a tiny JSX helper) and
 * `feelin` (our FEEL engine) are bundled.
 */
function isExternal(id) {
  if (id === 'inferno' || id.startsWith('inferno/')) return true
  if (id === 'min-dom' || id === 'min-dash') return true
  return /^(dmn-js|diagram-js|table-js)(\/|$)/.test(id)
}

/** Copy `src/styles/*.css` → `dist/assets/` after the bundle is written. */
const copyStyles = {
  name: 'copy-styles',
  writeBundle() {
    mkdirSync('dist/assets', { recursive: true })
    cpSync('src/styles', 'dist/assets', { recursive: true })
  },
}

/**
 * tsc writes one declaration file per module to `dist/types/`, with relative
 * imports that carry no extension. Node16/NodeNext resolution cannot follow
 * those, so they are bundled into `dist/index.d.ts` (ESM) and `dist/index.d.cts`
 * (CJS, so `require` doesn't get ESM types), and the per-module files go.
 */
const DECLARATIONS = 'dist/types'

/** Start from an empty `dist/`, so no file of an earlier build is packed. */
const cleanDist = {
  name: 'clean-dist',
  buildStart() {
    rmSync('dist', { recursive: true, force: true })
  },
}

const removeModuleDeclarations = {
  name: 'remove-module-declarations',
  writeBundle() {
    rmSync(DECLARATIONS, { recursive: true, force: true })
  },
}

/** @type {import('rollup').RollupOptions} */
const library = {
  input: 'src/index.ts',
  external: isExternal,
  output: [
    {
      file: 'dist/index.js',
      format: 'es',
      sourcemap: true,
    },
    {
      file: 'dist/index.cjs',
      format: 'cjs',
      sourcemap: true,
      exports: 'named',
    },
  ],
  plugins: [
    cleanDist,
    resolve({ browser: true, extensions: ['.ts', '.js', '.mjs'] }),
    typescript({
      tsconfig: './tsconfig.build.json',
      outDir: 'dist',
      declaration: true,
      declarationMap: false,
      declarationDir: DECLARATIONS,
    }),
    copyStyles,
  ],
}

/** @type {import('rollup').RollupOptions} */
const declarations = {
  input: `${DECLARATIONS}/index.d.ts`,
  external: isExternal,
  output: [
    { file: 'dist/index.d.ts', format: 'es' },
    { file: 'dist/index.d.cts', format: 'es' },
  ],
  plugins: [dts(), removeModuleDeclarations],
}

export default [library, declarations]
