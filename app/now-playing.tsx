import { GirisGerekliModal, type GirisGerekliNedeni } from '@/components/auth-required-modal';
import { IconSymbol } from '@/components/ui/icon-symbol';
import {
  MUZIK_HESAP_ISTEK_OLAYI,
  MUZIK_PROFIL_HEDEF_OLAYI,
  type HesapIstekModu,
} from '@/constants/navigation-events';
import { Sky } from '@/constants/theme';
import { muzikOynaticisiniKullan } from '@/providers/music-player-provider';
import { formatDuration } from '@/utils/time';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { DeviceEventEmitter, Modal, PanResponder, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function SuAnCaliyorSayfasi() {
  const yonlendirici = useRouter();
  const guvenliAlanBosluklari = useSafeAreaInsets();
  const {
    snapshot: anlikDurum,
    togglePlayback: oynatmayiDegistir,
    toggleShuffle: karistirmayiDegistir,
    toggleRepeat: tekrariDegistir,
    toggleFavorite: favoriyiDegistir,
    isFavorite: favoriMi,
    blockTrack: sarkiyiEngelle,
    isTrackBlocked: sarkiEngelliMi,
    isLoggedIn: girisYapildiMi,
    blockedTrackIds: engellenenSarkiKimlikleri,
    activeThemeId: aktifTemaKimligi,
    volume: sesDuzeyi,
    setVolume: sesDuzeyiniAyarla,
    next: sonrakiSarki,
    previous: oncekiSarki,
    selectTrack: sarkiSec,
    seekTo: saniyeyeGit,
    play: oynat,
  } = muzikOynaticisiniKullan();
  const [ilerlemeCubuguGenisligi, setIlerlemeCubuguGenisligi] = useState(0);
  const [sesCubuguGenisligi, setSesCubuguGenisligi] = useState(0);
  const [ilerlemeKaydiriliyorMu, setIlerlemeKaydiriliyorMu] = useState(false);
  const [kaydirmaOrani, setKaydirmaOrani] = useState(0);
  const [girisGerekliNedeni, setGirisGerekliNedeni] = useState<GirisGerekliNedeni | null>(null);
  const [engelBilgiModaliAcikMi, setEngelBilgiModaliAcikMi] = useState(false);
  const stiller = useMemo(() => stilleriOlustur(aktifTemaKimligi), [aktifTemaKimligi]);
  const engellenenSarkiKimlikKumesi = useMemo(() => new Set(engellenenSarkiKimlikleri), [engellenenSarkiKimlikleri]);

  const mevcutSarki = anlikDurum.currentTrack;
  const mevcutSarkiFavoriMi = favoriMi(mevcutSarki.id);
  const mevcutSarkiEngelliMi = sarkiEngelliMi(mevcutSarki.id);
  const oynatmaSirasi = anlikDurum.playbackOrder.length
    ? anlikDurum.playbackOrder
    : anlikDurum.queue.map((_, index) => index);
  const mevcutSiraKonumu = oynatmaSirasi.indexOf(anlikDurum.trackIndex);
  const siradakiSarkilarSirasi =
    mevcutSiraKonumu >= 0
      ? [...oynatmaSirasi.slice(mevcutSiraKonumu + 1), ...oynatmaSirasi.slice(0, mevcutSiraKonumu)]
      : oynatmaSirasi.filter((index) => index !== anlikDurum.trackIndex);
  const siradakiSarkilar = siradakiSarkilarSirasi.flatMap((index) => {
    const track = anlikDurum.queue[index];
    return track && !engellenenSarkiKimlikKumesi.has(track.id) ? [{ track, index }] : [];
  });
  const ilerlemeOrani = Math.min(anlikDurum.progressSec / mevcutSarki.durationSec, 1);
  const gosterilenOran = ilerlemeKaydiriliyorMu ? kaydirmaOrani : ilerlemeOrani;
  const onizlemeSaniyesi = Math.floor(mevcutSarki.durationSec * gosterilenOran);
  const router = yonlendirici;
  const insets = guvenliAlanBosluklari;
  const snapshot = anlikDurum;
  const togglePlayback = oynatmayiDegistir;
  const toggleShuffle = karistirmayiDegistir;
  const toggleRepeat = tekrariDegistir;
  const toggleFavorite = favoriyiDegistir;
  const blockTrack = sarkiyiEngelle;
  const isLoggedIn = girisYapildiMi;
  const volume = sesDuzeyi;
  const setVolume = sesDuzeyiniAyarla;
  const next = sonrakiSarki;
  const previous = oncekiSarki;
  const selectTrack = sarkiSec;
  const seekTo = saniyeyeGit;
  const play = oynat;
  const current = mevcutSarki;
  const currentIsFavorite = mevcutSarkiFavoriMi;
  const currentIsBlocked = mevcutSarkiEngelliMi;
  const playbackOrder = oynatmaSirasi;
  const upcomingTracks = siradakiSarkilar;
  const shownRatio = gosterilenOran;
  const previewSec = onizlemeSaniyesi;
  const progressTrackWidth = ilerlemeCubuguGenisligi;
  const setProgressTrackWidth = setIlerlemeCubuguGenisligi;
  const volumeTrackWidth = sesCubuguGenisligi;
  const setVolumeTrackWidth = setSesCubuguGenisligi;
  const isScrubbing = ilerlemeKaydiriliyorMu;
  const setIsScrubbing = setIlerlemeKaydiriliyorMu;
  const setScrubRatio = setKaydirmaOrani;
  const isBlockInfoModalOpen = engelBilgiModaliAcikMi;
  const setIsBlockInfoModalOpen = setEngelBilgiModaliAcikMi;
  const styles = stiller;

  const handleSeekPress = (x: number) => {
    if (progressTrackWidth <= 0) return;
    const ratio = Math.max(0, Math.min(x / progressTrackWidth, 1));
    seekTo(Math.floor(current.durationSec * ratio));
  };

  const updateScrubRatio = (x: number) => {
    if (progressTrackWidth <= 0) return 0;
    const ratio = Math.max(0, Math.min(x / progressTrackWidth, 1));
    setScrubRatio(ratio);
    return ratio;
  };

  const updateVolume = (x: number) => {
    if (volumeTrackWidth <= 0) return;
    const ratio = Math.max(0, Math.min(x / volumeTrackWidth, 1));
    setVolume(ratio);
  };

  const girisGerekliModaliniKapat = useCallback(() => {
    setGirisGerekliNedeni(null);
  }, []);

  const closeBlockInfoModal = useCallback(() => {
    setIsBlockInfoModalOpen(false);
  }, []);

  const openAccountMode = useCallback(
    (mode: HesapIstekModu) => {
      setGirisGerekliNedeni(null);
      router.navigate('/');
      setTimeout(() => {
        DeviceEventEmitter.emit(MUZIK_HESAP_ISTEK_OLAYI, mode);
      }, 0);
    },
    [router]
  );

  const handleFavoritePress = useCallback(() => {
    if (!isLoggedIn) {
      setGirisGerekliNedeni('favorite');
      return;
    }

    toggleFavorite(current.id);
  }, [current.id, isLoggedIn, toggleFavorite]);

  const handleBlockPress = useCallback(() => {
    if (!isLoggedIn) {
      setGirisGerekliNedeni('block');
      return;
    }

    blockTrack(current.id);
    setIsBlockInfoModalOpen(true);
  }, [blockTrack, current.id, isLoggedIn]);

  const openBlockedTracks = useCallback(() => {
    setIsBlockInfoModalOpen(false);
    router.navigate('/');
    setTimeout(() => {
      DeviceEventEmitter.emit(MUZIK_PROFIL_HEDEF_OLAYI, { section: 'music', tab: 'blocked' });
    }, 0);
  }, [router]);

  const progressPanResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (event) => {
      setIsScrubbing(true);
      updateScrubRatio(event.nativeEvent.locationX);
    },
    onPanResponderMove: (event) => {
      updateScrubRatio(event.nativeEvent.locationX);
    },
    onPanResponderRelease: (event) => {
      const ratio = updateScrubRatio(event.nativeEvent.locationX);
      setIsScrubbing(false);
      seekTo(Math.floor(current.durationSec * ratio));
    },
    onPanResponderTerminate: () => {
      setIsScrubbing(false);
    },
  });

  const volumePanResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (event) => {
      updateVolume(event.nativeEvent.locationX);
    },
    onPanResponderMove: (event) => {
      updateVolume(event.nativeEvent.locationX);
    },
  });

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 6, paddingBottom: insets.bottom + 14 }]}>
      <View style={styles.topRow}>
        <Pressable onPress={() => router.back()} style={styles.topIcon}>
          <IconSymbol name="chevron.down" size={26} color={Sky.text} />
        </Pressable>
        <Text style={styles.topTitle}>ŞU AN ÇALIYOR</Text>
        <View style={styles.topIconGhost} />
      </View>

      <ScrollView style={styles.scroller} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <View style={styles.artworkWrap}>
            <Image source={{ uri: current.cover }} style={styles.artwork} />
          </View>

          <View style={styles.trackBlock}>
            <View style={styles.titleRow}>
              <Pressable
                style={[styles.titleSide, currentIsBlocked && styles.blockButtonActive]}
                onPress={handleBlockPress}>
                <IconSymbol name="nosign" size={22} color={currentIsBlocked ? Sky.surface : Sky.textMuted} />
              </Pressable>
              <View style={styles.trackText}>
                <Text numberOfLines={1} style={styles.trackTitle}>
                  {current.title}
                </Text>
                <Text numberOfLines={1} style={styles.trackArtist}>
                  {current.artist}
                </Text>
              </View>
              <Pressable
                style={[styles.heartButton, currentIsFavorite && styles.heartButtonActive]}
                onPress={handleFavoritePress}>
                <IconSymbol name="heart.fill" size={25} color={currentIsFavorite ? Sky.surface : Sky.textMuted} />
              </Pressable>
            </View>
          </View>

          <View style={styles.progressWrap}>
            {isScrubbing ? (
              <View style={[styles.previewBubble, { left: `${shownRatio * 100}%` }]}>
                <Text style={styles.previewText}>{formatDuration(previewSec)}</Text>
              </View>
            ) : null}

            <Pressable
              style={styles.progressTrack}
              onLayout={(event) => setProgressTrackWidth(event.nativeEvent.layout.width)}
              onPress={(event) => handleSeekPress(event.nativeEvent.locationX)}
              {...progressPanResponder.panHandlers}>
              <View style={[styles.progressFill, { width: `${shownRatio * 100}%` }]} />
              <View style={[styles.progressThumb, { left: `${shownRatio * 100}%` }]} />
            </Pressable>
          </View>

          <View style={styles.progressMeta}>
            <Text style={styles.meta}>{formatDuration(isScrubbing ? previewSec : snapshot.progressSec)}</Text>
            <Text style={styles.meta}>{formatDuration(current.durationSec)}</Text>
          </View>

          <View style={styles.controls}>
            <Pressable style={styles.iconOnlyButton} onPress={toggleShuffle}>
              <IconSymbol size={24} name="shuffle" color={snapshot.isShuffle ? Sky.accent : Sky.text} />
            </Pressable>
            <Pressable style={styles.iconOnlyButton} onPress={previous}>
              <IconSymbol size={31} name="backward.fill" color={Sky.text} />
            </Pressable>
            <Pressable style={styles.mainBtn} onPress={togglePlayback}>
              <IconSymbol
                size={42}
                name={snapshot.mode === 'playing' ? 'pause.fill' : 'play.fill'}
                color={Sky.surface}
              />
            </Pressable>
            <Pressable style={styles.iconOnlyButton} onPress={next}>
              <IconSymbol size={31} name="forward.fill" color={Sky.text} />
            </Pressable>
            <Pressable style={styles.iconOnlyButton} onPress={toggleRepeat}>
              <IconSymbol size={24} name="repeat" color={snapshot.isRepeat ? Sky.accent : Sky.text} />
            </Pressable>
          </View>

          <View style={styles.volumeRow}>
            <Pressable style={styles.volumeIconButton} onPress={() => setVolume(volume - 0.1)}>
              <IconSymbol name="speaker.wave.1.fill" size={23} color={Sky.textMuted} />
            </Pressable>
            <Pressable
              style={styles.volumeTrack}
              onLayout={(event) => setVolumeTrackWidth(event.nativeEvent.layout.width)}
              onPress={(event) => updateVolume(event.nativeEvent.locationX)}
              {...volumePanResponder.panHandlers}>
              <View style={styles.volumeRail} />
              <View style={[styles.volumeFill, { width: `${volume * 100}%` }]} />
              <View style={[styles.volumeThumb, { left: `${volume * 100}%` }]} />
            </Pressable>
            <Pressable style={styles.volumeIconButton} onPress={() => setVolume(volume + 0.1)}>
              <IconSymbol name="speaker.wave.3.fill" size={23} color={Sky.textMuted} />
            </Pressable>
          </View>

          <View style={styles.statusPill}>
            <Text style={styles.statusText}>Durum: {snapshot.statusText}</Text>
          </View>
        </View>

        <View style={styles.upNextSection}>
          <View style={styles.upNextHeader}>
            <Text style={styles.upNextTitle}>Sıradakiler</Text>
            <Text style={styles.upNextCount}>{upcomingTracks.length} şarkı</Text>
          </View>

          <View style={styles.queueList}>
            {upcomingTracks.map(({ track, index }) => (
              <Pressable
                key={track.id}
                style={styles.queueRow}
                onPress={() => {
                  selectTrack(index, playbackOrder);
                  play();
                }}>
                <Image source={{ uri: track.cover }} style={styles.queueCover} />
                <View style={styles.queueText}>
                  <Text numberOfLines={1} style={styles.queueTitle}>
                    {track.title}
                  </Text>
                  <Text numberOfLines={1} style={styles.queueArtist}>
                    {track.artist}
                  </Text>
                </View>
                <Text style={styles.queueDuration}>{formatDuration(track.durationSec)}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>

      <GirisGerekliModal
        visible={girisGerekliNedeni !== null}
        reason={girisGerekliNedeni ?? 'favorite'}
        onClose={girisGerekliModaliniKapat}
        onSignIn={() => openAccountMode('signin')}
        onSignUp={() => openAccountMode('signup')}
      />

      <Modal visible={isBlockInfoModalOpen} transparent animationType="fade" onRequestClose={closeBlockInfoModal}>
        <View style={styles.infoModalBackdrop}>
          <Pressable style={styles.infoModalDismiss} onPress={closeBlockInfoModal} />
          <View style={styles.infoModalCard}>
            <Text style={styles.infoModalWatermark}>{'\u{1F614}'}</Text>
            <Pressable onPress={closeBlockInfoModal} style={styles.infoModalCloseButton}>
              <Text style={styles.infoModalCloseText}>X</Text>
            </Pressable>
            <Text style={styles.infoModalTitle}>Bilgilendirme</Text>
            <Text style={styles.infoModalMessage}>
              Senin için bu şarkıya erişim engeli koyduk. Tekrar dinlemek istersen Müzik Tercihleri bölümünden erişime açabilirsin.
            </Text>
            <View style={styles.infoModalActions}>
              <Pressable style={[styles.infoModalActionButton, styles.infoModalSecondaryButton]} onPress={openBlockedTracks}>
                <Text style={[styles.infoModalActionText, styles.infoModalSecondaryText]}>Engeli Aç</Text>
              </Pressable>
              <Pressable style={styles.infoModalActionButton} onPress={closeBlockInfoModal}>
                <Text style={styles.infoModalActionText}>Anladım</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const stilleriOlustur = (temaAnahtari: string) => {
  void temaAnahtari;
  return StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Sky.page,
  },
  topRow: {
    height: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
  },
  topIcon: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topIconGhost: {
    width: 38,
    height: 38,
  },
  topTitle: {
    color: Sky.text,
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0,
  },
  scroller: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 18,
    paddingBottom: 26,
    minHeight: 620,
    justifyContent: 'center',
    alignItems: 'stretch',
  },
  artworkWrap: {
    alignSelf: 'center',
    width: '74%',
    maxWidth: 280,
    aspectRatio: 1,
    borderRadius: 8,
    backgroundColor: Sky.surface,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 12 },
    elevation: 9,
  },
  artwork: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
    backgroundColor: Sky.pageDeep,
  },
  trackBlock: {
    marginTop: 20,
  },
  titleRow: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
  },
  titleSide: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackText: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
  },
  trackTitle: {
    color: Sky.text,
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
  },
  trackArtist: {
    marginTop: 4,
    color: Sky.text,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  heartButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heartButtonActive: {
    backgroundColor: Sky.accent,
  },
  blockButtonActive: {
    backgroundColor: Sky.text,
  },
  progressWrap: {
    marginTop: 14,
    position: 'relative',
  },
  progressTrack: {
    height: 4,
    borderRadius: 4,
    backgroundColor: Sky.progressTrack,
    position: 'relative',
    justifyContent: 'center',
  },
  progressFill: {
    height: 4,
    borderRadius: 4,
    backgroundColor: Sky.progressFill,
  },
  progressThumb: {
    position: 'absolute',
    top: '50%',
    marginTop: -5,
    marginLeft: -5,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Sky.accent,
  },
  previewBubble: {
    position: 'absolute',
    top: -34,
    marginLeft: -26,
    minWidth: 52,
    paddingHorizontal: 8,
    height: 24,
    borderRadius: 12,
    backgroundColor: Sky.text,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  previewText: {
    color: Sky.surface,
    fontSize: 11,
    fontWeight: '800',
  },
  progressMeta: {
    marginTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  meta: {
    color: Sky.text,
    fontSize: 12,
    fontWeight: '700',
  },
  controls: {
    marginTop: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconOnlyButton: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Sky.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Sky.accent,
    shadowOpacity: 0.26,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  volumeRow: {
    marginTop: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  volumeIconButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  volumeTrack: {
    flex: 1,
    height: 24,
    position: 'relative',
    justifyContent: 'center',
  },
  volumeRail: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 4,
    borderRadius: 4,
    backgroundColor: Sky.progressTrack,
  },
  volumeFill: {
    height: 4,
    borderRadius: 4,
    backgroundColor: Sky.progressFill,
  },
  volumeThumb: {
    position: 'absolute',
    top: 6,
    marginLeft: -6,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Sky.accent,
  },
  statusPill: {
    alignSelf: 'center',
    marginTop: 24,
    minHeight: 34,
    borderRadius: 8,
    backgroundColor: Sky.surfaceMuted,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusText: {
    color: Sky.textMuted,
    fontSize: 12,
    fontWeight: '800',
  },
  upNextSection: {
    marginHorizontal: 16,
    marginTop: 8,
    padding: 14,
    borderRadius: 8,
    backgroundColor: Sky.surfaceCard,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
  },
  upNextHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  upNextTitle: {
    color: Sky.text,
    fontSize: 18,
    fontWeight: '900',
  },
  upNextCount: {
    color: Sky.textMuted,
    fontSize: 12,
    fontWeight: '800',
  },
  queueList: {
    gap: 10,
  },
  queueRow: {
    minHeight: 58,
    borderRadius: 8,
    backgroundColor: Sky.surfaceMuted,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    gap: 10,
  },
  queueCover: {
    width: 42,
    height: 42,
    borderRadius: 6,
    backgroundColor: Sky.pageDeep,
  },
  queueText: {
    flex: 1,
    minWidth: 0,
  },
  queueTitle: {
    color: Sky.text,
    fontSize: 14,
    fontWeight: '900',
  },
  queueArtist: {
    marginTop: 2,
    color: Sky.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  queueDuration: {
    color: Sky.textMuted,
    fontSize: 12,
    fontWeight: '800',
  },
  infoModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(90, 46, 14, 0.24)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  infoModalDismiss: {
    ...StyleSheet.absoluteFillObject,
  },
  infoModalCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 24,
    paddingTop: 24,
    paddingRight: 22,
    paddingBottom: 20,
    paddingLeft: 22,
    backgroundColor: Sky.surfaceCard,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
    shadowColor: Sky.shadow,
    shadowOpacity: 0.2,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 12 },
    elevation: 10,
    overflow: 'hidden',
  },
  infoModalWatermark: {
    position: 'absolute',
    right: -8,
    bottom: -14,
    fontSize: 118,
    opacity: 0.12,
  },
  infoModalCloseButton: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Sky.surface,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
  },
  infoModalCloseText: {
    color: Sky.textMuted,
    fontSize: 15,
    fontWeight: '900',
  },
  infoModalTitle: {
    color: Sky.text,
    fontSize: 22,
    fontWeight: '900',
    marginRight: 36,
  },
  infoModalMessage: {
    color: Sky.textMuted,
    fontSize: 15,
    lineHeight: 22,
    marginTop: 10,
    marginRight: 10,
  },
  infoModalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 22,
  },
  infoModalActionButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Sky.accent,
    paddingHorizontal: 14,
  },
  infoModalSecondaryButton: {
    backgroundColor: Sky.surface,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
  },
  infoModalActionText: {
    color: Sky.surface,
    fontSize: 14,
    fontWeight: '900',
  },
  infoModalSecondaryText: {
    color: Sky.text,
  },
  });
};
