import { NavigationContainer } from '@react-navigation/native'
import { NavigationBar } from '@zoontek/react-native-navigation-bar'
import { StatusBar, useColorScheme } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import RootStack from './navigators/root-navigator'

const App = () => {
  const isDarkMode = useColorScheme() === 'dark'

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <StatusBar
          animated
          barStyle={isDarkMode ? 'light-content' : 'dark-content'}
        />
        <NavigationBar barStyle="dark-content" />
        <RootStack />
      </NavigationContainer>
    </SafeAreaProvider>
  )
}

export default App
