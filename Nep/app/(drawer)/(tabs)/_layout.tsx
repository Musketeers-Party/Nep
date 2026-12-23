import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { Tabs, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  BOTTOM_TAB_BAR_GAP,
  BOTTOM_TAB_BAR_HEIGHT,
  MAP_BOTTOM_TAB_BAR_GAP,
} from '~/components/bottomTabBarMetrics';
import { palette } from '~/components/onboarding/UI';

export default function TabLayout() {
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const tabBarStyle = [styles.tabBar, { marginBottom: bottom + BOTTOM_TAB_BAR_GAP }];

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.pinkText,
        tabBarInactiveTintColor: palette.subtle,
        tabBarStyle,
        tabBarLabelStyle: styles.tabLabel,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Bản đồ',
          tabBarStyle: [
            styles.tabBar,
            styles.floatingTabBar,
            { marginBottom: bottom + MAP_BOTTOM_TAB_BAR_GAP },
          ],
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'map' : 'map-outline'} size={21} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="two"
        options={{
          title: 'Khám phá',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'compass' : 'compass-outline'} size={21} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="drop"
        listeners={{
          tabPress: (e) => {
            e.preventDefault();
            router.push('/hunt/drop');
          },
        }}
        options={{
          title: '',
          tabBarIcon: () => (
            <View style={styles.dropWrap}>
              <LinearGradient
                colors={[palette.pink, palette.purple]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.dropBtn}>
                <Ionicons name="add" size={26} color={palette.text} />
              </LinearGradient>
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="vault"
        options={{
          title: 'Kho Gem',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'mail-open' : 'mail-open-outline'} size={21} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Hồ sơ',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'person' : 'person-outline'} size={21} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#110b20',
    borderColor: palette.border,
    borderWidth: 1,
    borderRadius: 26,
    height: BOTTOM_TAB_BAR_HEIGHT,
    marginHorizontal: 12,
    paddingBottom: 8,
    paddingTop: 6,
  },
  floatingTabBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  dropWrap: {
    marginTop: -22,
    shadowColor: palette.pink,
    shadowOpacity: 0.55,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  dropBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#110b20',
  },
});
