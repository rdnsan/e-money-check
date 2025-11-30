import {
  getDefaultConfig,
  mergeConfig,
  type MetroConfig,
} from '@react-native/metro-config'
import { dirname } from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 */
const config: MetroConfig = {}

export default mergeConfig(getDefaultConfig(__dirname), config)
