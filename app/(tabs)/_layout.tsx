import { CustomDrawerContent } from '@/components/CustomDrawerContent';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { createDrawerNavigator } from '@react-navigation/drawer';

import DashboardsScreen from './dashboards';
import DevicesScreen from './devices';
import HomeScreen from './index';
import OAuthScreen from './oauth';
import PluginsScreen from './plugins';
import ScenesScreen from './scenes';
import SensorsScreen from './sensors';
import SettingsScreen from './settings';

const Drawer = createDrawerNavigator();

export default function TabLayout() {
  const colorScheme = useColorScheme();

  return (
    <Drawer.Navigator
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={{
        headerStyle: {
          backgroundColor: colorScheme === 'dark' ? Colors.dark.background : Colors.light.background,
        },
        headerTintColor: colorScheme === 'dark' ? Colors.dark.text : Colors.light.text,
        drawerStyle: {
          width: 280,
        },
      }}
    >
      <Drawer.Screen
        name="index"
        component={HomeScreen}
        options={{
          title: 'Home',
        }}
      />
      <Drawer.Screen
        name="devices"
        component={DevicesScreen}
        options={{
          title: 'Devices',
        }}
      />
      <Drawer.Screen
        name="scenes"
        component={ScenesScreen}
        options={{
          title: 'Scenes',
        }}
      />
      <Drawer.Screen
        name="sensors"
        component={SensorsScreen}
        options={{
          title: 'Sensors',
        }}
      />
      <Drawer.Screen
        name="plugins"
        component={PluginsScreen}
        options={{
          title: 'Plugins',
        }}
      />
      <Drawer.Screen
        name="dashboards"
        component={DashboardsScreen}
        options={{
          title: 'Dashboards',
        }}
      />
      <Drawer.Screen
        name="oauth"
        component={OAuthScreen}
        options={{
          title: 'OAuth',
        }}
      />
      <Drawer.Screen
        name="settings"
        component={SettingsScreen}
        options={{
          title: 'Settings',
        }}
      />
    </Drawer.Navigator>
  );
}
