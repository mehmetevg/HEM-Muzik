import { GirisGerekliModal, type GirisGerekliNedeni } from '@/components/auth-required-modal';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { MUZIK_HESAP_ISTEK_OLAYI, type HesapIstekModu } from '@/constants/navigation-events';
import { Sky } from '@/constants/theme';
import { muzikOynaticisiniKullan } from '@/providers/music-player-provider';
import { formatDuration } from '@/utils/time';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { DeviceEventEmitter, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

export default function FavorilerSayfasi() {
  const yonlendirici = useRouter();
  const {
    snapshot: anlikDurum,
    favoriteTrackIds: favoriSarkiKimlikleri,
    selectTrack: sarkiSec,
    toggleFavorite: favoriyiDegistir,
    play: oynat,
    isLoggedIn: girisYapildiMi,
    activeThemeId: aktifTemaKimligi,
  } = muzikOynaticisiniKullan();
  const [girisGerekliNedeni, setGirisGerekliNedeni] = useState<GirisGerekliNedeni | null>(null);
  const stiller = useMemo(() => stilleriOlustur(aktifTemaKimligi), [aktifTemaKimligi]);
  const favoriSarkilar = anlikDurum.queue
    .map((track, index) => ({ track, index }))
    .filter(({ track }) => favoriSarkiKimlikleri.includes(track.id));

  const girisGerekliModaliniKapat = useCallback(() => {
    setGirisGerekliNedeni(null);
  }, []);

  const hesapModunuAc = useCallback(
    (mod: HesapIstekModu) => {
      setGirisGerekliNedeni(null);
      yonlendirici.navigate('/');
      setTimeout(() => {
        DeviceEventEmitter.emit(MUZIK_HESAP_ISTEK_OLAYI, mod);
      }, 0);
    },
    [yonlendirici]
  );

  const favoriTusunuYonet = useCallback(
    (sarkiKimligi: string) => {
      if (!girisYapildiMi) {
        setGirisGerekliNedeni('favorite');
        return;
      }

      favoriyiDegistir(sarkiKimligi);
    },
    [favoriyiDegistir, girisYapildiMi]
  );

  return (
    <>
      <ScrollView style={stiller.screen} showsVerticalScrollIndicator={false} contentContainerStyle={stiller.container}>
        <View style={stiller.header}>
          <Text style={stiller.title}>Favoriler</Text>
          <Text style={stiller.subtitle}>{favoriSarkilar.length} şarkı</Text>
        </View>

        {favoriSarkilar.length === 0 ? (
          <View style={stiller.emptyCard}>
            <View style={stiller.emptyIcon}>
              <IconSymbol name="heart.fill" size={38} color={Sky.surface} />
            </View>
            <Text style={stiller.emptyTitle}>Henüz favori yok</Text>
          </View>
        ) : (
          <View style={stiller.list}>
            {favoriSarkilar.map(({ track, index }) => (
              <Pressable
                key={track.id}
                onPress={() => {
                  sarkiSec(index);
                  oynat();
                }}
                style={[stiller.row, index === anlikDurum.trackIndex && stiller.rowActive]}>
                <Image source={{ uri: track.cover }} style={stiller.cover} />
                <View style={stiller.trackText}>
                  <Text numberOfLines={1} style={stiller.trackTitle}>
                    {track.title}
                  </Text>
                  <Text numberOfLines={1} style={stiller.trackArtist}>
                    {track.artist}
                  </Text>
                </View>
                <Text style={stiller.duration}>{formatDuration(track.durationSec)}</Text>
                <Pressable style={[stiller.heartButton, stiller.heartButtonActive]} onPress={() => favoriTusunuYonet(track.id)}>
                  <IconSymbol name="heart.fill" size={22} color={Sky.surface} />
                </Pressable>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>

      <GirisGerekliModal
        visible={girisGerekliNedeni !== null}
        reason={girisGerekliNedeni ?? 'favorite'}
        onClose={girisGerekliModaliniKapat}
        onSignIn={() => hesapModunuAc('signin')}
        onSignUp={() => hesapModunuAc('signup')}
      />
    </>
  );
}

const stilleriOlustur = (temaAnahtari: string) => {
  void temaAnahtari;
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: Sky.page,
    },
    container: {
      flexGrow: 1,
      backgroundColor: Sky.page,
      paddingHorizontal: 18,
      paddingTop: 48,
      paddingBottom: 190,
      gap: 18,
    },
    header: {
      gap: 4,
    },
    title: {
      color: Sky.text,
      fontSize: 34,
      fontWeight: '900',
    },
    subtitle: {
      color: Sky.textMuted,
      fontSize: 14,
      fontWeight: '700',
    },
    emptyCard: {
      flex: 1,
      minHeight: 390,
      borderRadius: 8,
      backgroundColor: Sky.surfaceCard,
      borderWidth: 1,
      borderColor: Sky.borderSoft,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 22,
      gap: 14,
    },
    emptyIcon: {
      width: 82,
      height: 82,
      borderRadius: 41,
      backgroundColor: Sky.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyTitle: {
      color: Sky.text,
      fontSize: 18,
      fontWeight: '900',
      textAlign: 'center',
    },
    list: {
      gap: 10,
    },
    row: {
      minHeight: 64,
      borderRadius: 8,
      backgroundColor: Sky.surfaceCard,
      borderWidth: 1,
      borderColor: Sky.borderSoft,
      flexDirection: 'row',
      alignItems: 'center',
      padding: 10,
      gap: 10,
    },
    rowActive: {
      backgroundColor: Sky.surfaceMuted,
      borderColor: Sky.accent,
    },
    cover: {
      width: 46,
      height: 46,
      borderRadius: 6,
      backgroundColor: Sky.pageDeep,
    },
    trackText: {
      flex: 1,
      minWidth: 0,
    },
    trackTitle: {
      color: Sky.text,
      fontSize: 14,
      fontWeight: '900',
    },
    trackArtist: {
      marginTop: 2,
      color: Sky.textMuted,
      fontSize: 12,
      fontWeight: '700',
    },
    duration: {
      color: Sky.textMuted,
      fontSize: 12,
      fontWeight: '800',
    },
    heartButton: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
    },
    heartButtonActive: {
      backgroundColor: Sky.accent,
    },
  });
};
