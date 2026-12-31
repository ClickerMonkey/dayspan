// Builds dist/dayspan.js: one minified ES5 UMD bundle (AMD module "ds", global `ds`, CommonJS
// exports) with iteratez bundled in, and its source map. The typings come from `npm run typings`.
import commonjs from '@rollup/plugin-commonjs';
import { nodeResolve } from '@rollup/plugin-node-resolve';
import terser from '@rollup/plugin-terser';
import typescript from '@rollup/plugin-typescript';

const watching = !!process.env.ROLLUP_WATCH;

export default {
  input: 'src/index.ts',
  // The sources import each other in cycles (Day <-> Identifier, Parse...); ES modules handle that.
  onwarn(warning, warn) {
    if (warning.code !== 'CIRCULAR_DEPENDENCY') warn(warning);
  },
  output: {
    file: 'dist/dayspan.js',
    format: 'umd',
    name: 'ds',
    amd: { id: 'ds' },
    esModule: true,
    sourcemap: true,
  },
  plugins: [
    nodeResolve(),
    commonjs(),
    typescript({
      tsconfig: './tsconfig.json',
      include: ['src/**/*.ts'],
      exclude: ['src/**/__tests__/**'],
      // Typings are emitted separately by tsconfig.typings.json.
      declaration: false,
      declarationDir: undefined,
      outDir: 'dist',
      sourceMap: true,
    }),
    !watching && terser({ ecma: 5, safari10: true }),
  ],
};
