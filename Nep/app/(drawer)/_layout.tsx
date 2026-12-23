import { useTranslation } from 'react-i18next';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { Drawer } from 'expo-router/drawer';

import { palette } from '~/components/onboarding/UI';

const DrawerLayout = () => {
  const { t } = useTranslation();
  return (
    <Drawer>
      <Drawer.Screen
        name="index"
        options={{
          headerTitle: t('nav.home'),
          drawerLabel: t('nav.home'),
          drawerIcon: ({ size, color }) => (
            <Ionicons name="home-outline" size={size} color={color} />
          ),
        }}
      />
      <Drawer.Screen
        name="(tabs)"
        options={{
          headerShown: false,
          headerTitle: 'Nép',
          drawerLabel: t('nav.hunt'),
          sceneStyle: { backgroundColor: palette.bg },
          drawerIcon: ({ size, color }) => (
            <MaterialIcons name="explore" size={size} color={color} />
          ),
        }}
      />
    </Drawer>
  );
};

export default DrawerLayout;
