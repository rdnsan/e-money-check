import { createNativeStackNavigator } from '@react-navigation/native-stack'
import HistoryScreen from '../screens/history-screen'
import HomeScreen from '../screens/home-screen'
import { RootStackParamList } from './type'

const Stack = createNativeStackNavigator<RootStackParamList>()

const RootStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="History" component={HistoryScreen} />
    </Stack.Navigator>
  )
}

export default RootStack
