import fs from 'node:fs'

import typescript from '@rollup/plugin-typescript'
import resolve from '@rollup/plugin-node-resolve'
import commonjs from '@rollup/plugin-commonjs'

const packageJson = JSON.parse(fs.readFileSync('./package.json', 'utf-8'))

export default {
  input: 'src/main.ts',
  output: [
    {
      file: packageJson.main,
      format: 'umd',
      sourcemap: true,
      name: 'ReverseGeocoder',
    },
  ],
  plugins: [
    resolve({ browser: true }),
    commonjs({
      requireReturnsDefault: true,
    }),
    typescript(),
  ],
}
