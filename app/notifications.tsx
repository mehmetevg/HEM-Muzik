import { IconSymbol } from '@/components/ui/icon-symbol';
import { Sky } from '@/constants/theme';
import { muzikOynaticisiniKullan } from '@/providers/music-player-provider';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export default function BildirimlerSayfasi() {
  const yonlendirici = useRouter();
  const { activeThemeId: aktifTemaKimligi } = muzikOynaticisiniKullan();
  const stiller = useMemo(() => stilleriOlustur(aktifTemaKimligi), [aktifTemaKimligi]);

  return (
    <View style={stiller.screen}>
      <View style={stiller.topBar}>
        <Pressable style={stiller.backButton} onPress={() => yonlendirici.back()}>
          <IconSymbol name="chevron.down" size={24} color={Sky.text} />
        </Pressable>
        <Text style={stiller.title}>BİLDİRİMLER</Text>
        <View style={stiller.topSpacer} />
      </View>

      <View style={stiller.emptyState}>
        <View style={stiller.iconWrap}>
          <IconSymbol name="bell" size={62} color={Sky.accent} />
          <View style={stiller.slash} />
        </View>
        <Text style={stiller.emptyTitle}>Bildirim yok</Text>
        <Text style={stiller.emptyText}>Henüz bildirim bulunmamaktadır.</Text>
      </View>
    </View>
  );
}

const stilleriOlustur = (temaAnahtari: string) => {
  void temaAnahtari;
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: Sky.page,
      paddingHorizontal: 20,
      paddingTop: 54,
      paddingBottom: 28,
    },
    topBar: {
      minHeight: 32,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    backButton: {
      width: 32,
      height: 32,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: {
      color: Sky.text,
      fontSize: 17,
      fontWeight: '900',
    },
    topSpacer: {
      width: 32,
      height: 32,
    },
    emptyState: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingBottom: 64,
    },
    iconWrap: {
      width: 112,
      height: 112,
      borderRadius: 56,
      backgroundColor: Sky.surfaceCard,
      borderWidth: 1,
      borderColor: Sky.borderSoft,
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
      shadowColor: Sky.shadow,
      shadowOpacity: 0.18,
      shadowRadius: 18,
      shadowOffset: { width: 0, height: 10 },
      elevation: 5,
    },
    slash: {
      position: 'absolute',
      width: 72,
      height: 6,
      borderRadius: 999,
      backgroundColor: Sky.text,
      transform: [{ rotate: '-48deg' }],
    },
    emptyTitle: {
      marginTop: 24,
      color: Sky.text,
      fontSize: 22,
      fontWeight: '900',
    },
    emptyText: {
      marginTop: 8,
      color: Sky.textMuted,
      fontSize: 13,
      fontWeight: '700',
      textAlign: 'center',
    },
  });
};
