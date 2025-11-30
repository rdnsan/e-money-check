import type { ConfigAPI, PluginItem, TransformOptions } from '@babel/core'
import type { PluginOptions } from 'babel-plugin-react-compiler'

const reactCompilerOptions: PluginOptions = {}

const presets: PluginItem[] = ['module:@react-native/babel-preset']

const plugins: PluginItem[] = [
  ['babel-plugin-react-compiler', reactCompilerOptions], // must run first!
]

/**
 * @see https://babeljs.io/docs/config-files
 */
function config(api: ConfigAPI): TransformOptions {
  api.cache.invalidate(() => process.env.NODE_ENV)

  return {
    presets,
    plugins,
  }
}

module.exports = config
