import { Button, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { RootStackScreenProps } from '../navigators/type'

const HistoryScreen = ({ navigation }: RootStackScreenProps<'History'>) => {
  const safeAreaInsets = useSafeAreaInsets()

  return (
    <View style={[styles.container, { paddingTop: safeAreaInsets.top }]}>
      <Text style={styles.welcome}>History Screen</Text>
      <Button title="Go to Home" onPress={() => navigation.push('Home')} />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'lightyellow',
    padding: 16,
    gap: 16,
  },
  welcome: { fontSize: 16 },
})

export default HistoryScreen
