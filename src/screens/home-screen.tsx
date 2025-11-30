import { useState } from 'react'
import { Button, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import NfcManager, { NfcTech } from 'react-native-nfc-manager'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { RootStackScreenProps } from '../navigators/type'

// Pre-step, call this before any NFC operations
NfcManager.start()

const HomeScreen = ({ navigation }: RootStackScreenProps<'Home'>) => {
  const safeAreaInsets = useSafeAreaInsets()

  const [nfcSupported, setNfcSupported] = useState(null)
  const [nfcEnabled, setNfcEnabled] = useState(null)
  const [scanning, setScanning] = useState(false)

  const readNdef = async () => {
    try {
      // register for the NFC tag with NDEF in it
      await NfcManager.requestTechnology(NfcTech.IsoDep)
      // the resolved tag object will contain `ndefMessage` property
      const tag = await NfcManager.getTag()
      console.warn('Tag found', tag)
    } catch (e) {
      console.warn('Oops!', e)
    } finally {
      // stop the nfc scanning
      NfcManager.cancelTechnologyRequest()
    }
  }

  return (
    <View style={[styles.container, { paddingTop: safeAreaInsets.top }]}>
      <Text style={styles.welcome}>Welcome to React Native!</Text>
      <Button
        title="Go to History"
        onPress={() => navigation.push('History')}
      />
      <TouchableOpacity onPress={readNdef}>
        <Text>Scan a Tag</Text>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'tan',
    padding: 16,
    gap: 16,
  },
  welcome: { fontSize: 16 },
})

export default HomeScreen
