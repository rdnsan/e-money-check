import { Button, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { RootStackScreenProps } from '../navigators/type'

const HomeScreen = ({ navigation }: RootStackScreenProps<'Home'>) => {
  const safeAreaInsets = useSafeAreaInsets()

  return (
    <View style={[styles.container, { paddingTop: safeAreaInsets.top }]}>
      <Text style={styles.welcome}>Welcome to React Native!</Text>
      <Button
        title="Go to History"
        onPress={() => navigation.push('History')}
      />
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
