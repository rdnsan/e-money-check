import { FlatCompat } from '@eslint/eslintrc'
import oxlint from 'eslint-plugin-oxlint'
import { defineConfig } from 'eslint/config'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const compat = new FlatCompat({
  baseDirectory: __dirname,
})

export default defineConfig([
  ...compat.extends('@react-native'),
  ...oxlint.configs['flat/recommended'], // oxlint should be the last one
  {
    rules: {
      'react-native/no-inline-styles': 'off',
    },
  },
])
