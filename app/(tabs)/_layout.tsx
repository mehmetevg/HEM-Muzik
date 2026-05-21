import { Tabs } from 'expo-router';
import React, { useMemo } from 'react';
import { DeviceEventEmitter, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FixedMiniPlayer } from '@/components/fixed-mini-player';
import { HapticTab } from '@/components/haptic-tab';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Sky } from '@/constants/theme';
import { muzikOynaticisiniKullan } from '@/providers/music-player-provider';

export default function SekmeYerlesimi() {
  const { activeThemeId: aktifTemaKimligi } = muzikOynaticisiniKullan();
  const guvenliAlanBosluklari = useSafeAreaInsets();
  const stiller = useMemo(() => stilleriOlustur(aktifTemaKimligi), [aktifTemaKimligi]);
  const sekmeCubuguStili = useMemo(
    () => ({
      height: 58 + guvenliAlanBosluklari.bottom,
      paddingBottom: guvenliAlanBosluklari.bottom,
      backgroundColor: Sky.tabBar,
      borderTopColor: Sky.borderSoft,
      borderTopWidth: 1,
    }),
    [guvenliAlanBosluklari.bottom]
  );

  return (
    <View key={aktifTemaKimligi} style={stiller.container}>
      <Tabs
        key={aktifTemaKimligi}
        screenOptions={{
          tabBarActiveTintColor: Sky.accent,
          tabBarInactiveTintColor: Sky.tabInactive,
          sceneStyle: stiller.scene,
          tabBarStyle: sekmeCubuguStili,
          tabBarBackground: () => <View style={stiller.tabBarBackground} />,
          tabBarLabelStyle: stiller.tabBarLabel,
          tabBarItemStyle: stiller.tabBarItem,
          headerShown: false,
          tabBarButton: HapticTab,
        }}>
        <Tabs.Screen
          name="index"
          listeners={{
            tabPress: () => {
              DeviceEventEmitter.emit('music-home-tab-press');
            },
          }}
          options={{
            title: 'Müzik',
            tabBarIcon: ({ color }) => <IconSymbol size={28} name="music.note.house.fill" color={color} />,
          }}
        />
        <Tabs.Screen
          name="favorites"
          options={{
            title: 'Favoriler',
            tabBarIcon: ({ color }) => <IconSymbol size={28} name="heart.fill" color={color} />,
          }}
        />
        <Tabs.Screen name="explore" options={{ href: null }} />
      </Tabs>
      <FixedMiniPlayer />
    </View>
  );
}

const stilleriOlustur = (temaAnahtari: string) => {
  void temaAnahtari;
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: Sky.page,
    },
    scene: {
      backgroundColor: Sky.page,
    },
    tabBarBackground: {
      flex: 1,
      backgroundColor: Sky.tabBar,
      borderTopWidth: 1,
      borderTopColor: Sky.borderSoft,
    },
    tabBarLabel: {
      fontSize: 12,
      fontWeight: '800',
      paddingBottom: 2,
    },
    tabBarItem: {
      paddingTop: 4,
    },
  });
};
