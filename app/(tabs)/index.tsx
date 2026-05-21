import { AVATAR_OPTIONS } from '@/constants/avatar-options';
import { GirisGerekliModal, type GirisGerekliNedeni } from '@/components/auth-required-modal';
import { IconSymbol } from '@/components/ui/icon-symbol';
import {
  MUZIK_HESAP_ISTEK_OLAYI,
  MUZIK_PROFIL_HEDEF_OLAYI,
  type HesapIstekModu,
  type MuzikProfilHedefi,
} from '@/constants/navigation-events';
import { SKY_THEME_OPTIONS, Sky, type ThemeId } from '@/constants/theme';
import { isSupabaseConfigured } from '@/lib/supabase';
import { muzikOynaticisiniKullan, type BildirimTercihleri } from '@/providers/music-player-provider';
import { formatDuration } from '@/utils/time';
import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  DeviceEventEmitter,
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  View,
  ViewStyle,
} from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

type CalmaListesiKarti = {
  id: string;
  title: string;
  subtitle: string;
  coverTracks: string[];
  trackIds: string[];
};

type HesapGeriBildirimModalDurumu = {
  title: string;
  message: string;
  watermark: string;
} | null;

type CalmaListesiSilmeModalDurumu = {
  playlistId: string;
  title: string;
  message: string;
  watermark: string;
} | null;

type PlaylistCard = CalmaListesiKarti;

const varsayilanCalmaListesiSablonlari = [
  {
    id: 'default-favorites',
    title: 'Favorilerim',
  },
];

const defaultPlaylistTemplates = varsayilanCalmaListesiSablonlari;
const getGreetingByHour = saateGoreSelamlamaGetir;

function saateGoreSelamlamaGetir(date = new Date()) {
  const hour = date.getHours();

  if (hour >= 6 && hour < 12) return 'Günaydın';
  if (hour >= 12 && hour < 19) return 'İyi günler';
  if (hour >= 19 && hour < 23) return 'İyi akşamlar';
  return 'İyi geceler';
}

function CalmaListesiKapagi({
  coverTracks,
  style,
  emptyIconName = 'music.note.house.fill',
}: {
  coverTracks: string[];
  style: StyleProp<ViewStyle>;
  emptyIconName?: 'heart.fill' | 'music.note.house.fill';
}) {
  const artworkStyles = gorselStilleriniOlustur();
  const uniqueCovers = [...new Set(coverTracks)].filter(Boolean).slice(0, 4);

  if (uniqueCovers.length === 0) {
    return (
      <View style={[style, artworkStyles.playlistArtworkBase, artworkStyles.playlistArtworkEmpty]}>
        <IconSymbol name={emptyIconName} size={28} color={Sky.textSubtle} />
      </View>
    );
  }

  if (uniqueCovers.length === 1) {
    return (
      <View style={[style, artworkStyles.playlistArtworkBase]}>
        <Image source={{ uri: uniqueCovers[0] }} style={artworkStyles.playlistArtworkImage} />
      </View>
    );
  }

  return (
    <View style={[style, artworkStyles.playlistArtworkBase, artworkStyles.playlistArtworkGrid]}>
      {Array.from({ length: 4 }).map((_, index) => {
        const uri = uniqueCovers[index];
        return uri ? (
          <Image key={`${uri}-${index}`} source={{ uri }} style={artworkStyles.playlistArtworkCell} />
        ) : (
          <View key={`empty-${index}`} style={[artworkStyles.playlistArtworkCell, artworkStyles.playlistArtworkEmptyCell]} />
        );
      })}
    </View>
  );
}

function AvatarGorseli({
  imageSource,
  style,
  compact = false,
}: {
  imageSource: number | null;
  style: StyleProp<ViewStyle>;
  compact?: boolean;
}) {
  const artworkStyles = gorselStilleriniOlustur();
  if (!imageSource) {
    return (
      <View style={[style, artworkStyles.avatarEmptyOption]}>
        <View style={[artworkStyles.avatarEmptyCircle, compact && artworkStyles.avatarEmptyCircleCompact]}>
          <IconSymbol
            name="person"
            size={compact ? 13 : 18}
            color={Sky.textMuted}
            style={artworkStyles.avatarEmptyPersonIcon}
          />
          <View style={[artworkStyles.avatarEmptySlash, compact && artworkStyles.avatarEmptySlashCompact]} />
        </View>
      </View>
    );
  }

  return (
    <View style={style}>
      <Image
        source={imageSource}
        style={[artworkStyles.accountAvatarImage, compact ? artworkStyles.avatarImageCompactCrop : artworkStyles.avatarImageCrop]}
        contentFit="cover"
        contentPosition="center"
      />
    </View>
  );
}

const PlaylistArtwork = CalmaListesiKapagi;
const AvatarArtwork = AvatarGorseli;

function gorselStilleriniOlustur() {
  return StyleSheet.create({
    playlistArtworkBase: {
      overflow: 'hidden',
      backgroundColor: Sky.pageDeep,
    },
    playlistArtworkImage: {
      width: '100%',
      height: '100%',
    },
    playlistArtworkEmpty: {
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Sky.surfaceMuted,
    },
    playlistArtworkGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
    },
    playlistArtworkCell: {
      width: '50%',
      height: '50%',
    },
    playlistArtworkEmptyCell: {
      backgroundColor: Sky.surfaceMuted,
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.18)',
    },
    accountAvatarImage: {
      width: '100%',
      height: '100%',
    },
    avatarImageCrop: {
      width: '100%',
      height: '100%',
    },
    avatarImageCompactCrop: {
      width: '100%',
      height: '100%',
    },
    avatarEmptyOption: {
      width: '100%',
      height: '100%',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Sky.surfaceMuted,
    },
    avatarEmptyCircle: {
      width: '62%',
      height: '62%',
      borderRadius: 999,
      borderWidth: 3,
      borderColor: Sky.textMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarEmptyCircleCompact: {
      width: '64%',
      height: '64%',
      borderWidth: 2,
    },
    avatarEmptyPersonIcon: {
      position: 'absolute',
    },
    avatarEmptySlash: {
      width: '78%',
      height: 4,
      borderRadius: 999,
      backgroundColor: Sky.textMuted,
      transform: [{ rotate: '-42deg' }],
    },
    avatarEmptySlashCompact: {
      height: 3,
    },
  });
}

export default function AnaSayfa() {
  const router = useRouter();
  const {
    snapshot: anlikDurum,
    favoriteTrackIds: favoriSarkiKimlikleri,
    recentTrackIds: sonDinlenenSarkiKimlikleri,
    searchTrackIds: aramaSarkiKimlikleri,
    currentUsername: mevcutKullaniciAdi,
    currentUserEmail: mevcutKullaniciEpostasi,
    currentAvatarId: mevcutAvatarKimligi,
    isLoggedIn: girisYapildiMi,
    isSupabaseReady: supabaseHazirMi,
    activeThemeId: aktifTemaKimligi,
    notificationPreferences: bildirimTercihleri,
    blockedTrackIds: engellenenSarkiKimlikleri,
    playlists: calmaListeleri,
    play: oynat,
    selectTrack: sarkiSec,
    toggleFavorite: favoriyiDegistir,
    isFavorite: favoriMi,
    createPlaylist: calmaListesiOlustur,
    updatePlaylist: calmaListesiniGuncelle,
    deletePlaylist: calmaListesiniSil,
    addSearchTrack: aramaSarkisiEkle,
    removeSearchTrack: aramaSarkisiSil,
    clearSearchHistory: aramaGecmisiniTemizle,
    signIn: girisYap,
    signUp: uyeOl,
    changePassword: sifreDegistir,
    updateAvatar: avatariGuncelle,
    updateNotificationPreferences: bildirimTercihleriniGuncelle,
    setAppTheme: uygulamaTemasiniAyarla,
    unblockTrack: sarkiEngeliniKaldir,
    logout: cikisYap,
  } = muzikOynaticisiniKullan();
  const [aramaAcikMi, setAramaAcikMi] = useState(false);
  const [aramaMetni, setAramaMetni] = useState('');
  const [hesapModalAcikMi, setHesapModalAcikMi] = useState(false);
  const [hesapModu, setHesapModu] = useState<'signin' | 'signup'>('signin');
  const [kullaniciAdiGirisi, setKullaniciAdiGirisi] = useState('');
  const [epostaGirisi, setEpostaGirisi] = useState('');
  const [sifreGirisi, setSifreGirisi] = useState('');
  const [hesapSifresiGosterilsinMi, setHesapSifresiGosterilsinMi] = useState(false);
  const [hesapMesgulMu, setHesapMesgulMu] = useState(false);
  const [avatarSeciciAcikMi, setAvatarSeciciAcikMi] = useState(false);
  const [avatarMesgulMu, setAvatarMesgulMu] = useState(false);
  const [calmaListesiModalAcikMi, setCalmaListesiModalAcikMi] = useState(false);
  const [aktifCalmaListesi, setAktifCalmaListesi] = useState<CalmaListesiKarti | null>(null);
  const [duzenlenenCalmaListesiKimligi, setDuzenlenenCalmaListesiKimligi] = useState<string | null>(null);
  const [calmaListesiAdi, setCalmaListesiAdi] = useState('');
  const [seciliSarkiKimlikleri, setSeciliSarkiKimlikleri] = useState<string[]>([]);
  const [girisGerekliNedeni, setGirisGerekliNedeni] = useState<GirisGerekliNedeni | null>(null);
  const [hesapGeriBildirimModali, setHesapGeriBildirimModali] = useState<HesapGeriBildirimModalDurumu>(null);
  const [ayarGeriBildirimModali, setAyarGeriBildirimModali] = useState<HesapGeriBildirimModalDurumu>(null);
  const [calmaListesiSilmeModali, setCalmaListesiSilmeModali] = useState<CalmaListesiSilmeModalDurumu>(null);
  const [genisleyenProfilBolumu, setGenisleyenProfilBolumu] = useState<'settings' | 'music' | 'info' | null>(null);
  const [ayarModalTuru, setAyarModalTuru] = useState<'password' | 'notifications' | 'theme' | null>(null);
  const [kutuphaneSekmesi, setKutuphaneSekmesi] = useState<'artists' | 'blocked'>('artists');
  const [mevcutSifreGirisi, setMevcutSifreGirisi] = useState('');
  const [yeniSifreGirisi, setYeniSifreGirisi] = useState('');
  const [sifreTekrariGirisi, setSifreTekrariGirisi] = useState('');
  const [mevcutSifreGosterilsinMi, setMevcutSifreGosterilsinMi] = useState(false);
  const [yeniSifreGosterilsinMi, setYeniSifreGosterilsinMi] = useState(false);
  const [sifreTekrariGosterilsinMi, setSifreTekrariGosterilsinMi] = useState(false);
  const [sifreMesgulMu, setSifreMesgulMu] = useState(false);
  const [bildirimTaslagi, setBildirimTaslagi] = useState<BildirimTercihleri>(bildirimTercihleri);
  const [temaTaslagiKimligi, setTemaTaslagiKimligi] = useState<ThemeId>(aktifTemaKimligi);
  const [selamlamaMetni, setSelamlamaMetni] = useState(() => saateGoreSelamlamaGetir());
  const snapshot = anlikDurum;
  const favoriteTrackIds = favoriSarkiKimlikleri;
  const recentTrackIds = sonDinlenenSarkiKimlikleri;
  const searchTrackIds = aramaSarkiKimlikleri;
  const currentUsername = mevcutKullaniciAdi;
  const currentUserEmail = mevcutKullaniciEpostasi;
  const currentAvatarId = mevcutAvatarKimligi;
  const isLoggedIn = girisYapildiMi;
  const isSupabaseReady = supabaseHazirMi;
  const activeThemeId = aktifTemaKimligi;
  const notificationPreferences = bildirimTercihleri;
  const blockedTrackIds = engellenenSarkiKimlikleri;
  const playlists = calmaListeleri;
  const play = oynat;
  const selectTrack = sarkiSec;
  const toggleFavorite = favoriyiDegistir;
  const isFavorite = favoriMi;
  const createPlaylist = calmaListesiOlustur;
  const updatePlaylist = calmaListesiniGuncelle;
  const deletePlaylist = calmaListesiniSil;
  const addSearchTrack = aramaSarkisiEkle;
  const removeSearchTrack = aramaSarkisiSil;
  const clearSearchHistory = aramaGecmisiniTemizle;
  const signIn = girisYap;
  const signUp = uyeOl;
  const changePassword = sifreDegistir;
  const updateAvatar = avatariGuncelle;
  const updateNotificationPreferences = bildirimTercihleriniGuncelle;
  const setAppTheme = uygulamaTemasiniAyarla;
  const unblockTrack = sarkiEngeliniKaldir;
  const logout = cikisYap;
  const isSearchOpen = aramaAcikMi;
  const setIsSearchOpen = setAramaAcikMi;
  const searchText = aramaMetni;
  const setSearchText = setAramaMetni;
  const isAccountModalOpen = hesapModalAcikMi;
  const setIsAccountModalOpen = setHesapModalAcikMi;
  const accountMode = hesapModu;
  const setAccountMode = setHesapModu;
  const usernameInput = kullaniciAdiGirisi;
  const setUsernameInput = setKullaniciAdiGirisi;
  const emailInput = epostaGirisi;
  const setEmailInput = setEpostaGirisi;
  const passwordInput = sifreGirisi;
  const setPasswordInput = setSifreGirisi;
  const showAccountPassword = hesapSifresiGosterilsinMi;
  const setShowAccountPassword = setHesapSifresiGosterilsinMi;
  const isAccountBusy = hesapMesgulMu;
  const setIsAccountBusy = setHesapMesgulMu;
  const isAvatarPickerOpen = avatarSeciciAcikMi;
  const setIsAvatarPickerOpen = setAvatarSeciciAcikMi;
  const isAvatarBusy = avatarMesgulMu;
  const setIsAvatarBusy = setAvatarMesgulMu;
  const isPlaylistModalOpen = calmaListesiModalAcikMi;
  const setIsPlaylistModalOpen = setCalmaListesiModalAcikMi;
  const activePlaylist = aktifCalmaListesi;
  const setActivePlaylist = setAktifCalmaListesi;
  const editingPlaylistId = duzenlenenCalmaListesiKimligi;
  const setEditingPlaylistId = setDuzenlenenCalmaListesiKimligi;
  const playlistName = calmaListesiAdi;
  const setPlaylistName = setCalmaListesiAdi;
  const selectedTrackIds = seciliSarkiKimlikleri;
  const setSelectedTrackIds = setSeciliSarkiKimlikleri;
  const accountFeedbackModal = hesapGeriBildirimModali;
  const setAccountFeedbackModal = setHesapGeriBildirimModali;
  const settingsFeedbackModal = ayarGeriBildirimModali;
  const setSettingsFeedbackModal = setAyarGeriBildirimModali;
  const playlistDeleteModal = calmaListesiSilmeModali;
  const setPlaylistDeleteModal = setCalmaListesiSilmeModali;
  const expandedProfileSection = genisleyenProfilBolumu;
  const setExpandedProfileSection = setGenisleyenProfilBolumu;
  const settingsModalType = ayarModalTuru;
  const setSettingsModalType = setAyarModalTuru;
  const libraryInsightTab = kutuphaneSekmesi;
  const setLibraryInsightTab = setKutuphaneSekmesi;
  const currentPasswordInput = mevcutSifreGirisi;
  const setCurrentPasswordInput = setMevcutSifreGirisi;
  const newPasswordInput = yeniSifreGirisi;
  const setNewPasswordInput = setYeniSifreGirisi;
  const confirmPasswordInput = sifreTekrariGirisi;
  const setConfirmPasswordInput = setSifreTekrariGirisi;
  const showCurrentPassword = mevcutSifreGosterilsinMi;
  const setShowCurrentPassword = setMevcutSifreGosterilsinMi;
  const showNewPassword = yeniSifreGosterilsinMi;
  const setShowNewPassword = setYeniSifreGosterilsinMi;
  const showConfirmPassword = sifreTekrariGosterilsinMi;
  const setShowConfirmPassword = setSifreTekrariGosterilsinMi;
  const isPasswordBusy = sifreMesgulMu;
  const setIsPasswordBusy = setSifreMesgulMu;
  const notificationDraft = bildirimTaslagi;
  const setNotificationDraft = setBildirimTaslagi;
  const themeDraftId = temaTaslagiKimligi;
  const setThemeDraftId = setTemaTaslagiKimligi;
  const greetingText = selamlamaMetni;
  const setGreetingText = setSelamlamaMetni;
  const styles = useMemo(() => createStyles(activeThemeId), [activeThemeId]);
  const playlistScrollY = useSharedValue(0);
  const playlistTranslateY = useSharedValue(0);
  const accountTranslateX = useSharedValue(0);
  const detailScrollY = useSharedValue(0);
  const detailTranslateY = useSharedValue(0);
  const accountDrawerWidth = useMemo(() => {
    const screenWidth = Dimensions.get('window').width;
    return Math.min(Math.max(screenWidth * 0.58, 320), 430);
  }, []);
  const blockedTrackIdSet = useMemo(() => new Set(blockedTrackIds), [blockedTrackIds]);
  const visibleQueue = useMemo(
    () => snapshot.queue.filter((track) => !blockedTrackIdSet.has(track.id)),
    [blockedTrackIdSet, snapshot.queue]
  );

  const recentTrackEntries = useMemo(() => {
    return recentTrackIds.flatMap((trackId) => {
      const index = snapshot.queue.findIndex((track) => track.id === trackId);
      const track = index >= 0 ? snapshot.queue[index] : null;
      return track && !blockedTrackIdSet.has(track.id) ? [{ track, index }] : [];
    });
  }, [blockedTrackIdSet, recentTrackIds, snapshot.queue]);
  const recentTracks = recentTrackEntries.slice(0, 5);
  const searchTrackEntries = useMemo(() => {
    return searchTrackIds.flatMap((trackId) => {
      const index = snapshot.queue.findIndex((track) => track.id === trackId);
      const track = index >= 0 ? snapshot.queue[index] : null;
      return track && !blockedTrackIdSet.has(track.id) ? [{ track, index }] : [];
    });
  }, [blockedTrackIdSet, searchTrackIds, snapshot.queue]);
  const favoriteTrackIdSet = useMemo(() => new Set(favoriteTrackIds), [favoriteTrackIds]);
  const selectedAvatarOption = useMemo(
    () => AVATAR_OPTIONS.find((avatar) => avatar.id === currentAvatarId) ?? null,
    [currentAvatarId]
  );
  const recentTrackWeightMap = useMemo(() => {
    return new Map(
      recentTrackIds.map((trackId, index) => [
        trackId,
        Math.max(1, recentTrackIds.length - index),
      ])
    );
  }, [recentTrackIds]);
  const recentArtistWeightMap = useMemo(() => {
    const weights = new Map<string, number>();

    recentTrackEntries.forEach(({ track }, index) => {
      const artistKey = track.artist.toLocaleLowerCase('tr-TR');
      const nextWeight = Math.max(1, recentTrackEntries.length - index);
      weights.set(artistKey, (weights.get(artistKey) ?? 0) + nextWeight);
    });

    return weights;
  }, [recentTrackEntries]);
  const suggestedTracks = useMemo(() => {
    const rankedTracks = snapshot.queue
      .map((track, index) => {
        if (blockedTrackIdSet.has(track.id)) {
          return null;
        }
        const artistKey = track.artist.toLocaleLowerCase('tr-TR');
        let score = 0;

        if (track.id === snapshot.currentTrack.id) score -= 18;
        if (favoriteTrackIdSet.has(track.id)) score += 8;
        if (artistKey === snapshot.currentTrack.artist.toLocaleLowerCase('tr-TR')) score += 5;
        score += (recentArtistWeightMap.get(artistKey) ?? 0) * 2;
        score -= (recentTrackWeightMap.get(track.id) ?? 0) * 3;
        if (!recentTrackWeightMap.has(track.id)) score += 4;
        if (!favoriteTrackIdSet.has(track.id) && !recentTrackWeightMap.has(track.id)) score += 1;

        return { track, index, score };
      })
      .filter((item): item is { track: (typeof snapshot.queue)[number]; index: number; score: number } => item !== null)
      .sort((left, right) => right.score - left.score || left.index - right.index);

    const pickedArtists = new Map<string, number>();
    const suggestions: { track: (typeof rankedTracks)[number]['track']; index: number }[] = [];

    rankedTracks.forEach(({ track, index }) => {
      if (suggestions.length >= 5) return;

      const artistKey = track.artist.toLocaleLowerCase('tr-TR');
      const artistCount = pickedArtists.get(artistKey) ?? 0;
      if (artistCount >= 2) return;

      pickedArtists.set(artistKey, artistCount + 1);
      suggestions.push({ track, index });
    });

    rankedTracks.forEach(({ track, index }) => {
      if (suggestions.length >= 5) return;
      if (suggestions.some((item) => item.track.id === track.id)) return;
      suggestions.push({ track, index });
    });

    return suggestions;
  }, [
    favoriteTrackIdSet,
    recentArtistWeightMap,
    recentTrackWeightMap,
    snapshot,
    blockedTrackIdSet,
  ]);
  const normalizedSearch = searchText.trim().toLocaleLowerCase('tr-TR');
  const searchResults = useMemo(
    () =>
      snapshot.queue
        .map((track, index) => ({ track, index }))
        .filter(({ track }) => {
          if (!normalizedSearch) return false;
          if (blockedTrackIdSet.has(track.id)) return false;
          const title = track.title.toLocaleLowerCase('tr-TR');
          const artist = track.artist.toLocaleLowerCase('tr-TR');
          return title.includes(normalizedSearch) || artist.includes(normalizedSearch);
        }),
    [blockedTrackIdSet, normalizedSearch, snapshot.queue]
  );

  const favoriteCoverTracks = visibleQueue
    .filter((track) => favoriteTrackIds.includes(track.id))
    .map((track) => track.cover);
  const defaultPlaylistCards: PlaylistCard[] = [
    {
      ...defaultPlaylistTemplates[0],
      subtitle: `${favoriteTrackIds.length} şarkı`,
      coverTracks: favoriteCoverTracks,
      trackIds: favoriteTrackIds,
    },
  ];

  const createdPlaylistCards: PlaylistCard[] = playlists.map((playlist) => {
    const tracks = visibleQueue.filter((track) => playlist.trackIds.includes(track.id));
    return {
      id: playlist.id,
      title: playlist.title,
      subtitle: `${playlist.trackIds.length} şarkı`,
      coverTracks: tracks.map((track) => track.cover),
      trackIds: playlist.trackIds,
    };
  });

  const allPlaylistCards: PlaylistCard[] = [...defaultPlaylistCards, ...createdPlaylistCards];
  const activePlaylistTracks =
    activePlaylist?.trackIds.flatMap((trackId) => {
      const index = snapshot.queue.findIndex((track) => track.id === trackId);
      const track = index >= 0 ? snapshot.queue[index] : null;
      return track && !blockedTrackIdSet.has(track.id) ? [{ track, index }] : [];
    }) ?? [];
  const activePlaylistOrder = activePlaylistTracks.map(({ index }) => index);
  const activePlaylistIsEditable = activePlaylist !== null && !activePlaylist.id.startsWith('default-');
  const favoritePreferenceTracks = useMemo(
    () => visibleQueue.filter((track) => favoriteTrackIds.includes(track.id)),
    [favoriteTrackIds, visibleQueue]
  );
  const blockedTracks = useMemo(
    () =>
      blockedTrackIds.flatMap((trackId) => {
        const track = snapshot.queue.find((item) => item.id === trackId);
        return track ? [track] : [];
      }),
    [blockedTrackIds, snapshot.queue]
  );

  const closeSearch = useCallback(() => {
    setIsSearchOpen(false);
    setSearchText('');
  }, []);

  useFocusEffect(
    useCallback(() => {
      closeSearch();
      const subscription = DeviceEventEmitter.addListener('music-home-tab-press', closeSearch);
      return () => subscription.remove();
    }, [closeSearch])
  );

  const girisGerekliModaliniKapat = useCallback(() => {
    setGirisGerekliNedeni(null);
  }, []);

  const closeAccountFeedbackModal = useCallback(() => {
    setAccountFeedbackModal(null);
  }, []);

  const closeSettingsFeedbackModal = useCallback(() => {
    setSettingsFeedbackModal(null);
  }, []);

  const closePlaylistDeleteModal = useCallback(() => {
    setPlaylistDeleteModal(null);
  }, []);

  const openAccountModalForMode = useCallback(
    (mode: HesapIstekModu) => {
      setGirisGerekliNedeni(null);
      setAccountMode(mode);
      setUsernameInput(currentUsername ?? '');
      setEmailInput(currentUserEmail ?? '');
      setPasswordInput('');
      setShowAccountPassword(false);
      setIsAvatarPickerOpen(false);
      setIsAccountModalOpen(true);
    },
    [currentUserEmail, currentUsername]
  );

  const girisGerekliNedeniIste = useCallback((reason: GirisGerekliNedeni) => {
    setGirisGerekliNedeni(reason);
  }, []);

  const ensureLibraryAccess = useCallback(
    (reason: GirisGerekliNedeni) => {
      if (isLoggedIn) return true;
      girisGerekliNedeniIste(reason);
      return false;
    },
    [girisGerekliNedeniIste, isLoggedIn]
  );

  const handleFavoritePress = useCallback(
    (trackId: string) => {
      if (!ensureLibraryAccess('favorite')) return;
      toggleFavorite(trackId);
    },
    [ensureLibraryAccess, toggleFavorite]
  );

  const openPlaylistModal = () => {
    if (!ensureLibraryAccess('playlist')) return;
    setEditingPlaylistId(null);
    setPlaylistName('');
    setSelectedTrackIds([]);
    setIsPlaylistModalOpen(true);
  };

  const closePlaylistModal = useCallback(() => {
    setIsPlaylistModalOpen(false);
    setEditingPlaylistId(null);
    setPlaylistName('');
    setSelectedTrackIds([]);
  }, []);

  const openAccountModal = useCallback(() => {
    openAccountModalForMode('signin');
  }, [openAccountModalForMode]);

  const closeAccountModal = useCallback(() => {
    setIsAccountModalOpen(false);
    setPasswordInput('');
    setShowAccountPassword(false);
    setIsAccountBusy(false);
    setIsAvatarPickerOpen(false);
    setIsAvatarBusy(false);
  }, []);

  const closeActivePlaylist = useCallback(() => {
    setActivePlaylist(null);
  }, []);

  const openEditPlaylistModal = (playlist: PlaylistCard) => {
    if (playlist.id.startsWith('default-')) return;
    if (!ensureLibraryAccess('playlist')) return;
    setEditingPlaylistId(playlist.id);
    setPlaylistName(playlist.title);
    setSelectedTrackIds(playlist.trackIds);
    setActivePlaylist(null);
    setIsPlaylistModalOpen(true);
  };

  const toggleSelectedTrack = (trackId: string) => {
    setSelectedTrackIds((current) =>
      current.includes(trackId) ? current.filter((id) => id !== trackId) : [...current, trackId]
    );
  };

  const savePlaylist = () => {
    if (!ensureLibraryAccess('playlist')) return;
    if (!playlistName.trim()) {
      setSettingsFeedbackModal({
        title: 'Bir Adım Daha Var',
        message: 'Önce liste adı yaz.',
        watermark: '\u{1F4FC}',
      });
      return;
    }
    if (!editingPlaylistId && selectedTrackIds.length === 0) {
      setSettingsFeedbackModal({
        title: 'Bir Adım Daha Var',
        message: 'Listeye en az bir şarkı ekle.',
        watermark: '\u{1F4FC}',
      });
      return;
    }

    if (editingPlaylistId) {
      updatePlaylist(editingPlaylistId, playlistName, selectedTrackIds);
    } else {
      createPlaylist(playlistName, selectedTrackIds);
    }
    closePlaylistModal();
  };

  const deleteActivePlaylist = () => {
    if (!activePlaylist || !activePlaylistIsEditable) return;
    if (!ensureLibraryAccess('playlist')) return;
    setPlaylistDeleteModal({
      playlistId: activePlaylist.id,
      title: 'Çalma Listesi',
      message: 'Bu liste silinsin mi?',
      watermark: '\u{1F5D1}',
    });
  };

  const confirmDeletePlaylist = useCallback(() => {
    if (!playlistDeleteModal) return;
    deletePlaylist(playlistDeleteModal.playlistId);
    setActivePlaylist(null);
    setPlaylistDeleteModal(null);
  }, [deletePlaylist, playlistDeleteModal]);

  const updateActivePlaylistTracks = (trackIds: string[]) => {
    if (!activePlaylist || !activePlaylistIsEditable) return;
    if (!ensureLibraryAccess('playlist')) return;
    const nextPlaylist = {
      ...activePlaylist,
      subtitle: `${trackIds.length} şarkı`,
      trackIds,
    };
    setActivePlaylist(nextPlaylist);
    updatePlaylist(activePlaylist.id, activePlaylist.title, trackIds);
  };

  const removeTrackFromActivePlaylist = (trackId: string) => {
    updateActivePlaylistTracks(activePlaylist?.trackIds.filter((id) => id !== trackId) ?? []);
  };

  const moveTrackInActivePlaylist = (trackId: string, direction: 1 | -1) => {
    if (!activePlaylist) return;
    const currentIndex = activePlaylist.trackIds.indexOf(trackId);
    const nextIndex = currentIndex + direction;
    if (currentIndex < 0 || nextIndex < 0 || nextIndex >= activePlaylist.trackIds.length) return;

    const nextTrackIds = [...activePlaylist.trackIds];
    const [movedTrackId] = nextTrackIds.splice(currentIndex, 1);
    nextTrackIds.splice(nextIndex, 0, movedTrackId);
    updateActivePlaylistTracks(nextTrackIds);
  };

  const playPlaylistTrack = (index: number) => {
    selectTrack(index, activePlaylistOrder);
    play();
    setActivePlaylist(null);
  };

  const playActivePlaylist = () => {
    const firstTrack = activePlaylistTracks[0];
    if (!firstTrack) return;
    playPlaylistTrack(firstTrack.index);
  };

  const showNotifications = () => {
    router.push('/notifications');
  };

  const playSelectedTrack = useCallback(
    (index: number, playbackOrder?: number[]) => {
      selectTrack(index, playbackOrder);
      play();
    },
    [play, selectTrack]
  );

  const playFromSearch = (index: number, trackId: string) => {
    addSearchTrack(trackId);
    playSelectedTrack(index);
  };

  const openFavoritePreferenceTrack = useCallback(
    (trackId: string) => {
      const index = snapshot.queue.findIndex((track) => track.id === trackId);
      if (index < 0) return;
      playSelectedTrack(index);
      router.push('/now-playing');
    },
    [playSelectedTrack, router, snapshot.queue]
  );

  const handleSignIn = async () => {
    setIsAccountBusy(true);
    const result = await signIn(usernameInput, passwordInput);
    setIsAccountBusy(false);

    if (!result.success) {
      setAccountFeedbackModal({
        title: 'Üzgünüm',
        message: result.message ?? 'Giriş yapılamadı.',
        watermark: '\u{1F464}',
      });
      return;
    }

    closeAccountModal();
    setAccountFeedbackModal({
      title: 'Hoşgeldin',
      message: 'İyi dinlemeler.',
      watermark: '\u{1F3B5}',
    });
  };

  const handleSignUp = async () => {
    setIsAccountBusy(true);
    const result = await signUp(usernameInput, emailInput, passwordInput);
    setIsAccountBusy(false);

    if (!result.success) {
      setAccountFeedbackModal({
        title: 'Üzgünüm',
        message: result.message ?? 'Üyelik oluşturulamadı.',
        watermark: '\u{1F464}',
      });
      return;
    }

    closeAccountModal();
    setAccountFeedbackModal({
      title: result.requiresEmailConfirmation ? 'Bir Adım Daha Var' : 'Hoş Geldin',
      message: result.message ?? 'Hesabın oluşturuldu.',
      watermark: '\u{1F464}',
    });
  };

  const handleLogout = async () => {
    await logout();
    closeAccountModal();
    setAccountFeedbackModal({
      title: 'Görüşürüz',
      message: 'Çıkış yaptın. Yeniden geldiğinde müzik burada seni bekliyor.',
      watermark: '\u{1F44B}',
    });
  };

  const handleAvatarSelect = async (avatarId: string | null) => {
    setIsAvatarBusy(true);
    const result = await updateAvatar(avatarId);
    setIsAvatarBusy(false);

    if (!result.success) {
      Alert.alert('Hesap', result.message ?? 'Avatar güncellenemedi.');
      return;
    }

    setIsAvatarPickerOpen(false);
  };

  const closeSettingsModal = useCallback(() => {
    setSettingsModalType(null);
    setIsPasswordBusy(false);
  }, []);

  const openSettingsModal = useCallback(
    (type: 'password' | 'notifications' | 'theme') => {
      if (type === 'password') {
        setCurrentPasswordInput('');
        setNewPasswordInput('');
        setConfirmPasswordInput('');
        setShowCurrentPassword(false);
        setShowNewPassword(false);
        setShowConfirmPassword(false);
      }

      if (type === 'notifications') {
        setNotificationDraft(notificationPreferences);
      }

      if (type === 'theme') {
        setThemeDraftId(activeThemeId);
      }

      setSettingsModalType(type);
    },
    [activeThemeId, notificationPreferences]
  );

  const toggleProfileSection = useCallback((section: 'settings' | 'music' | 'info') => {
    setExpandedProfileSection((current) => (current === section ? null : section));
  }, []);

  const savePasswordChange = async () => {
    if (!currentPasswordInput.trim() || !newPasswordInput.trim() || !confirmPasswordInput.trim()) {
      setSettingsFeedbackModal({
        title: 'Dikkat',
        message: 'Lütfen tüm şifre alanlarını doldur.',
        watermark: '\u{1F512}',
      });
      return;
    }

    if (newPasswordInput.trim().length < 6) {
      setSettingsFeedbackModal({
        title: 'Dikkat',
        message: 'Yeni şifre en az 6 karakter olmalı.',
        watermark: '\u{1F512}',
      });
      return;
    }

    if (newPasswordInput.trim() !== confirmPasswordInput.trim()) {
      setSettingsFeedbackModal({
        title: 'Dikkat',
        message: 'Yeni şifre alanları aynı olmalı.',
        watermark: '\u{1F512}',
      });
      return;
    }

    setIsPasswordBusy(true);
    const result = await changePassword(currentPasswordInput, newPasswordInput);
    setIsPasswordBusy(false);

    if (!result.success) {
      setSettingsFeedbackModal({
        title: 'Dikkat',
        message: result.message ?? 'Şifre değiştirilemedi.',
        watermark: '\u{1F512}',
      });
      return;
    }

    closeSettingsModal();
    setSettingsFeedbackModal({
      title: 'Tamamlandı',
      message: result.message ?? 'Şifre güncellendi.',
      watermark: '\u{1F512}',
    });
  };

  const saveNotificationSettings = () => {
    updateNotificationPreferences(notificationDraft);
    closeSettingsModal();
    setSettingsFeedbackModal({
      title: 'Bildirimler Güncellendi',
      message: 'Bildirim tercihlerin kaydedildi.',
      watermark: '\u{1F514}',
    });
  };

  const saveThemeSettings = () => {
    setAppTheme(themeDraftId);
    closeSettingsModal();
    setSettingsFeedbackModal({
      title: 'Tema Güncellendi',
      message: 'Uygulama teman güncellendi.',
      watermark: '\u{1F3A8}',
    });
  };

  useEffect(() => {
    if (isPlaylistModalOpen) {
      playlistTranslateY.value = 0;
      playlistScrollY.value = 0;
    }
  }, [isPlaylistModalOpen, playlistScrollY, playlistTranslateY]);

  useEffect(() => {
    if (isAccountModalOpen) {
      accountTranslateX.value = accountDrawerWidth;
      accountTranslateX.value = withTiming(0, { duration: 220 });
    }
  }, [accountDrawerWidth, accountTranslateX, isAccountModalOpen]);

  useEffect(() => {
    setNotificationDraft(notificationPreferences);
  }, [notificationPreferences]);

  useEffect(() => {
    setThemeDraftId(activeThemeId);
  }, [activeThemeId]);

  useEffect(() => {
    const updateGreeting = () => {
      setGreetingText(getGreetingByHour());
    };

    updateGreeting();
    const intervalId = setInterval(updateGreeting, 60_000);

    return () => clearInterval(intervalId);
  }, []);

  useEffect(() => {
    const subscription = DeviceEventEmitter.addListener(MUZIK_HESAP_ISTEK_OLAYI, (mode?: HesapIstekModu) => {
      openAccountModalForMode(mode === 'signup' ? 'signup' : 'signin');
    });

    return () => subscription.remove();
  }, [openAccountModalForMode]);

  useEffect(() => {
    const subscription = DeviceEventEmitter.addListener(MUZIK_PROFIL_HEDEF_OLAYI, (target?: MuzikProfilHedefi) => {
      openAccountModalForMode('signin');

      if (!target) return;

      setExpandedProfileSection(target.section);

      if (target.section === 'music') {
        setLibraryInsightTab(target.tab ?? 'artists');
      }
    });

    return () => subscription.remove();
  }, [openAccountModalForMode]);

  useEffect(() => {
    if (activePlaylist) {
      detailTranslateY.value = 0;
      detailScrollY.value = 0;
    }
  }, [activePlaylist, detailScrollY, detailTranslateY]);

  const playlistScrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      playlistScrollY.value = Math.max(0, event.contentOffset.y);
    },
  });

  const detailScrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      detailScrollY.value = Math.max(0, event.contentOffset.y);
    },
  });

  const playlistPanGesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetY(12)
        .failOffsetX([-18, 18])
        .onUpdate((event) => {
          if (playlistScrollY.value > 1 || event.translationY < 0) return;
          playlistTranslateY.value = event.translationY;
        })
        .onEnd((event) => {
          const shouldClose = playlistTranslateY.value > 90 || event.velocityY > 900;
          if (shouldClose) {
            playlistTranslateY.value = withTiming(420, { duration: 180 }, (finished) => {
              if (finished) {
                playlistTranslateY.value = 0;
                runOnJS(closePlaylistModal)();
              }
            });
            return;
          }

          playlistTranslateY.value = withSpring(0, { damping: 18, stiffness: 220 });
        }),
    [closePlaylistModal, playlistScrollY, playlistTranslateY]
  );

  const accountPanGesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX(12)
        .failOffsetY([-18, 18])
        .onUpdate((event) => {
          if (event.translationX < 0) return;
          accountTranslateX.value = event.translationX;
        })
        .onEnd((event) => {
          const shouldClose = accountTranslateX.value > 90 || event.velocityX > 900;
          if (shouldClose) {
            accountTranslateX.value = withTiming(accountDrawerWidth + 24, { duration: 180 }, (finished) => {
              if (finished) {
                accountTranslateX.value = 0;
                runOnJS(closeAccountModal)();
              }
            });
            return;
          }

          accountTranslateX.value = withSpring(0, { damping: 18, stiffness: 220 });
        }),
    [accountDrawerWidth, accountTranslateX, closeAccountModal]
  );

  const detailPanGesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetY(12)
        .failOffsetX([-18, 18])
        .onUpdate((event) => {
          if (detailScrollY.value > 1 || event.translationY < 0) return;
          detailTranslateY.value = event.translationY;
        })
        .onEnd((event) => {
          const shouldClose = detailTranslateY.value > 90 || event.velocityY > 900;
          if (shouldClose) {
            detailTranslateY.value = withTiming(420, { duration: 180 }, (finished) => {
              if (finished) {
                detailTranslateY.value = 0;
                runOnJS(closeActivePlaylist)();
              }
            });
            return;
          }

          detailTranslateY.value = withSpring(0, { damping: 18, stiffness: 220 });
        }),
    [closeActivePlaylist, detailScrollY, detailTranslateY]
  );

  const detailCardAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: detailTranslateY.value }],
  }));

  const playlistCardAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: playlistTranslateY.value }],
  }));

  const accountCardAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: accountTranslateX.value }],
  }));

  return (
    <>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.container}>
        <View style={styles.header}>
          {isSearchOpen ? (
            <View style={styles.searchBar}>
              <IconSymbol name="magnifyingglass" size={22} color={Sky.textMuted} />
              <TextInput
                autoFocus
                value={searchText}
                onChangeText={setSearchText}
                style={styles.searchInput}
                placeholder="Şarkı veya sanatçı ara"
                placeholderTextColor={Sky.textSubtle}
              />
              <Pressable style={styles.cancelButton} onPress={closeSearch}>
                <Text style={styles.cancelText}>İptal</Text>
              </Pressable>
            </View>
          ) : (
            <>
              <View style={styles.headerText}>
                <Text style={styles.greeting}>HEM Müzik HEMen Müzik</Text>
                <Text style={styles.subtitle}>{greetingText}</Text>
              </View>
              <View style={styles.headerActions}>
                <Pressable style={styles.headerIcon} onPress={() => setIsSearchOpen(true)}>
                  <IconSymbol name="magnifyingglass" size={25} color={Sky.text} />
                </Pressable>
                <Pressable style={styles.headerIcon} onPress={showNotifications}>
                  <IconSymbol name="bell" size={23} color={Sky.text} />
                </Pressable>
                <Pressable style={styles.headerIcon} onPress={openAccountModal}>
                  {isLoggedIn && selectedAvatarOption?.imageSource ? (
                    <AvatarArtwork
                      imageSource={selectedAvatarOption.imageSource}
                      style={styles.headerAvatarImage}
                      compact
                    />
                  ) : (
                    <IconSymbol name="person" size={23} color={Sky.text} />
                  )}
                </Pressable>
              </View>
            </>
          )}
        </View>

        {isSearchOpen ? (
          <View style={styles.searchSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Arama Sonuçları</Text>
              {normalizedSearch ? <Text style={styles.seeAll}>{`${searchResults.length} sonuç`}</Text> : null}
            </View>
            <View style={styles.resultList}>
              {normalizedSearch && searchResults.length === 0 ? (
                <View style={styles.emptySearch}>
                  <Text style={styles.emptySearchTitle}>Sonuç bulunamadı</Text>
                  <Text style={styles.emptySearchText}>Şarkı veya sanatçı adını kontrol et.</Text>
                </View>
              ) : null}

              {searchResults.map(({ track, index }) => (
                <Pressable key={track.id} style={styles.resultRow} onPress={() => playFromSearch(index, track.id)}>
                  <Image source={{ uri: track.cover }} style={styles.resultCover} />
                  <View style={styles.resultText}>
                    <Text numberOfLines={1} style={styles.resultTitle}>
                      {track.title}
                    </Text>
                    <Text numberOfLines={1} style={styles.resultArtist}>
                      {track.artist}
                    </Text>
                  </View>
                  <Pressable
                    style={[styles.resultHeart, isFavorite(track.id) && styles.resultHeartActive]}
                    onPress={() => handleFavoritePress(track.id)}>
                    <IconSymbol
                      name="heart.fill"
                      size={22}
                      color={isFavorite(track.id) ? Sky.surface : Sky.textSubtle}
                    />
                  </Pressable>
                </Pressable>
              ))}
            </View>
            {searchTrackEntries.length > 0 ? (
              <View style={styles.searchHistorySection}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Geçmişin</Text>
                  <Pressable onPress={clearSearchHistory}>
                    <Text style={styles.seeAll}>Temizle</Text>
                  </Pressable>
                </View>
                <View style={styles.resultList}>
                  {searchTrackEntries.map(({ track, index }) => (
                    <View key={`history-${track.id}`} style={styles.resultRow}>
                      <Pressable style={styles.resultContent} onPress={() => playFromSearch(index, track.id)}>
                        <Image source={{ uri: track.cover }} style={styles.resultCover} />
                        <View style={styles.resultText}>
                          <Text numberOfLines={1} style={styles.resultTitle}>
                            {track.title}
                          </Text>
                          <Text numberOfLines={1} style={styles.resultArtist}>
                            {track.artist}
                          </Text>
                        </View>
                      </Pressable>
                      <View style={styles.resultActions}>
                        <Text style={styles.resultMeta}>{formatDuration(track.durationSec)}</Text>
                        <Pressable style={styles.resultDelete} onPress={() => removeSearchTrack(track.id)}>
                          <Text style={styles.resultDeleteText}>×</Text>
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}
          </View>
        ) : (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Son Dinlenenler</Text>
            </View>
            {recentTracks.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.recentScrollContent}>
                {recentTracks.map(({ track, index }) => (
                  <Pressable key={track.id} style={styles.recentMusicCard} onPress={() => playSelectedTrack(index)}>
                    <View style={styles.coverWrap}>
                      <Image source={{ uri: track.cover }} style={styles.coverImage} />
                      <View style={styles.smallPlay}>
                        <IconSymbol name="play.fill" size={18} color={Sky.surface} />
                      </View>
                    </View>
                    <Text numberOfLines={1} style={styles.cardTitle}>
                      {track.title}
                    </Text>
                    <Text numberOfLines={1} style={styles.cardArtist}>
                      {track.artist}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            ) : (
              <View style={styles.emptyRecent}>
                <Text style={styles.emptyRecentText}>Dinlediklerin burada görünecek</Text>
              </View>
            )}

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Sizin İçin Önerilenler</Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.recentScrollContent}>
              {suggestedTracks.map(({ track, index }) => {
                return (
                  <Pressable key={track.id} style={styles.recentMusicCard} onPress={() => playSelectedTrack(index)}>
                    <View style={styles.coverWrap}>
                      <Image source={{ uri: track.cover }} style={styles.coverImage} />
                      <View style={styles.smallPlay}>
                        <IconSymbol name="play.fill" size={18} color={Sky.surface} />
                      </View>
                    </View>
                    <Text numberOfLines={1} style={styles.cardTitle}>
                      {track.title}
                    </Text>
                    <Text numberOfLines={1} style={styles.cardArtist}>
                      {track.artist}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Çalma Listeleri</Text>
              <Pressable style={styles.createPlaylistButton} onPress={openPlaylistModal}>
                <IconSymbol name="plus" size={18} color={Sky.surface} />
                <Text style={styles.createPlaylistText}>Oluştur</Text>
              </Pressable>
            </View>
              <View style={styles.playlistGrid}>
                {allPlaylistCards.map((playlist) => (
                  <Pressable key={playlist.id} style={styles.playlistCard} onPress={() => setActivePlaylist(playlist)}>
                    <PlaylistArtwork
                      coverTracks={playlist.coverTracks}
                      style={styles.playlistCover}
                      emptyIconName={playlist.id === 'default-favorites' ? 'heart.fill' : 'music.note.house.fill'}
                    />
                    <View style={styles.playlistOverlay} />
                    <View style={styles.playlistText}>
                      <Text numberOfLines={1} style={styles.playlistTitle}>
                        {playlist.title}
                      </Text>
                      <Text numberOfLines={1} style={styles.playlistSubtitle}>
                        {playlist.subtitle}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
          </>
        )}
      </ScrollView>

      <Modal visible={isAccountModalOpen} transparent animationType="fade" onRequestClose={closeAccountModal}>
        <GestureHandlerRootView style={styles.modalRoot}>
          <View style={styles.accountBackdrop}>
            <Pressable style={styles.accountBackdropDismiss} onPress={closeAccountModal} />
            <GestureDetector gesture={accountPanGesture}>
              <Animated.View style={[styles.accountDrawer, { width: accountDrawerWidth }, accountCardAnimatedStyle]}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Hesap</Text>
                <Pressable onPress={closeAccountModal} style={styles.modalClose}>
                  <Text style={styles.modalCloseText}>Kapat</Text>
                </Pressable>
              </View>

              <ScrollView
                style={styles.accountDrawerScroll}
                contentContainerStyle={styles.accountDrawerContent}
                showsVerticalScrollIndicator={false}>
              {isLoggedIn ? (
                <View style={styles.accountProfileShell}>
                  <View style={styles.accountProfileMain}>
                    <View style={styles.accountProfileHero}>
                      <View style={styles.accountAvatarWrap}>
                        <View style={styles.accountAvatar}>
                          {selectedAvatarOption?.imageSource ? (
                            <AvatarArtwork
                              imageSource={selectedAvatarOption.imageSource}
                              style={styles.accountAvatarImage}
                            />
                          ) : (
                            <IconSymbol name="person" size={34} color={Sky.surface} />
                          )}
                        </View>
                        <Pressable
                          style={styles.accountAvatarEdit}
                          disabled={isAvatarBusy}
                          onPress={() => setIsAvatarPickerOpen((current) => !current)}>
                          <IconSymbol name="pencil" size={18} color={Sky.surface} />
                        </Pressable>
                      </View>
                      <View style={styles.accountProfileInfo}>
                        <Text numberOfLines={1} style={styles.accountName}>
                          {currentUsername}
                        </Text>
                        {currentUserEmail ? (
                          <Text numberOfLines={1} style={styles.accountEmail}>
                            {currentUserEmail}
                          </Text>
                        ) : null}
                        <Text style={styles.accountStatusLine}>Giriş yapılmış durumda</Text>
                      </View>
                    </View>

                    <View style={styles.accountDivider} />

                    {isAvatarPickerOpen ? (
                      <View style={styles.avatarPickerWrap}>
                        <View style={styles.avatarPickerCard}>
                          <Text style={styles.avatarPickerTitle}>Avatar seç</Text>
                        <View style={styles.avatarGrid}>
                          {AVATAR_OPTIONS.map((avatar) => {
                            const isSelected = (!currentAvatarId && avatar.id === 'none') || currentAvatarId === avatar.id;
                            return (
                              <Pressable
                                key={avatar.id}
                                style={[
                                  styles.avatarOption,
                                  avatar.id === 'none' && styles.avatarOptionNone,
                                  isSelected && styles.avatarOptionSelected,
                                ]}
                                disabled={isAvatarBusy}
                                onPress={() => handleAvatarSelect(avatar.id === 'none' ? null : avatar.id)}>
                                <AvatarArtwork
                                  imageSource={avatar.imageSource}
                                  style={styles.avatarOptionImage}
                                  compact
                                />
                                {isSelected ? (
                                  <View style={styles.avatarSelectedBadge}>
                                    <Text style={styles.avatarSelectedBadgeText}>✓</Text>
                                  </View>
                                ) : null}
                              </Pressable>
                            );
                          })}
                        </View>
                          {isAvatarBusy ? <Text style={styles.avatarSavingText}>Kaydediliyor...</Text> : null}
                        </View>
                      </View>
                    ) : null}

                    <View style={styles.profileAccordionStack}>
                      <View style={styles.profileAccordionSection}>
                        <Pressable
                          style={styles.profileAccordionHeader}
                          onPress={() => toggleProfileSection('settings')}>
                          <View style={styles.profileAccordionHeaderMain}>
                            <View style={styles.profileAccordionHeaderIcon}>
                              <IconSymbol name="person.crop.circle.fill" size={22} color={Sky.accent} />
                            </View>
                            <View style={styles.profileAccordionHeaderCopy}>
                              <Text style={styles.profileAccordionHeaderTitle}>Hesap Ayarları</Text>
                              <Text style={styles.profileAccordionHeaderText}>
                                Şifre, bildirim ve tema işlemlerini yönet.
                              </Text>
                            </View>
                          </View>
                          <IconSymbol
                            name={expandedProfileSection === 'settings' ? 'chevron.down' : 'chevron.right'}
                            size={22}
                            color={Sky.textMuted}
                          />
                        </Pressable>

                        {expandedProfileSection === 'settings' ? (
                          <View style={styles.profileAccordionSimpleBody}>
                            <Pressable style={styles.profileAccordionSimpleOption} onPress={() => openSettingsModal('password')}>
                              <View style={styles.profileAccordionOptionCopy}>
                                <Text style={styles.profileAccordionOptionTitle}>Şifre Değiştir</Text>
                                <Text style={styles.profileAccordionOptionText}>Eski ve yeni şifreni güncelle.</Text>
                              </View>
                            </Pressable>
                            <Pressable style={styles.profileAccordionSimpleOption} onPress={() => openSettingsModal('notifications')}>
                              <View style={styles.profileAccordionOptionCopy}>
                                <Text style={styles.profileAccordionOptionTitle}>Bildirim Ayarları</Text>
                                <Text style={styles.profileAccordionOptionText}>Almak istediğin bildirimleri seç.</Text>
                              </View>
                            </Pressable>
                            <Pressable
                              style={[styles.profileAccordionSimpleOption, styles.profileAccordionSimpleOptionLast]}
                              onPress={() => openSettingsModal('theme')}>
                              <View style={styles.profileAccordionOptionCopy}>
                                <Text style={styles.profileAccordionOptionTitle}>Tema Ayarları</Text>
                                <Text style={styles.profileAccordionOptionText}>Uygulamanın görünüşünü değiştir.</Text>
                              </View>
                            </Pressable>
                          </View>
                        ) : null}
                      </View>

                      <View style={[styles.profileAccordionSection, styles.musicPreferenceSection]}>
                        <Pressable
                          style={[styles.profileAccordionHeader, styles.musicPreferenceHeader]}
                          onPress={() => toggleProfileSection('music')}>
                          <View style={styles.profileAccordionHeaderMain}>
                            <View style={styles.profileAccordionHeaderIcon}>
                              <IconSymbol name="music.note" size={22} color={Sky.accent} />
                            </View>
                            <View style={styles.profileAccordionHeaderCopy}>
                              <Text style={styles.profileAccordionHeaderTitle}>Müzik Tercihleri</Text>
                              <Text style={styles.profileAccordionHeaderText}>
                                Favorilerin ve engellediğin şarkılar burada.
                              </Text>
                            </View>
                          </View>
                          <IconSymbol
                            name={expandedProfileSection === 'music' ? 'chevron.down' : 'chevron.right'}
                            size={22}
                            color={Sky.textMuted}
                          />
                        </Pressable>

                        {expandedProfileSection === 'music' ? (
                          <View style={styles.musicPreferenceBody}>
                            <View style={styles.musicPreferenceTabs}>
                              <Pressable
                                style={[styles.musicPreferenceTab, libraryInsightTab === 'artists' && styles.musicPreferenceTabActive]}
                                onPress={() => setLibraryInsightTab('artists')}>
                                <Text
                                  style={[
                                    styles.musicPreferenceTabText,
                                    libraryInsightTab === 'artists' && styles.musicPreferenceTabTextActive,
                                  ]}>
                                  Favori Sanatçılar
                                </Text>
                              </Pressable>
                              <Pressable
                                style={[styles.musicPreferenceTab, libraryInsightTab === 'blocked' && styles.musicPreferenceTabActive]}
                                onPress={() => setLibraryInsightTab('blocked')}>
                                <Text
                                  style={[
                                    styles.musicPreferenceTabText,
                                    libraryInsightTab === 'blocked' && styles.musicPreferenceTabTextActive,
                                  ]}>
                                  Engellenen Şarkılar
                                </Text>
                              </Pressable>
                            </View>

                            {libraryInsightTab === 'artists' ? (
                              favoritePreferenceTracks.length > 0 ? (
                                <View style={styles.musicPreferenceList}>
                                  {favoritePreferenceTracks.map((track) => (
                                    <Pressable
                                      key={track.id}
                                      style={[styles.musicPreferenceItem, styles.musicPreferenceFavoriteItem]}
                                      onPress={() => openFavoritePreferenceTrack(track.id)}>
                                      <View style={styles.musicPreferenceFavoriteMeta}>
                                        <Text numberOfLines={1} style={styles.musicPreferenceFavoriteArtist}>
                                          {track.artist}
                                        </Text>
                                        <Text numberOfLines={1} style={styles.musicPreferenceFavoriteTrack}>
                                          {track.title}
                                        </Text>
                                      </View>
                                      <View style={styles.musicPreferenceFavoriteAction}>
                                        <IconSymbol name="play.fill" size={14} color={Sky.accent} />
                                        <Text style={styles.musicPreferenceFavoriteActionText}>Dinle</Text>
                                      </View>
                                    </Pressable>
                                  ))}
                                </View>
                              ) : (
                                <View style={styles.musicPreferenceEmptyCard}>
                                  <Text style={styles.musicPreferenceEmptyTitle}>Henüz favori şarkın yok</Text>
                                  <Text style={styles.musicPreferenceEmptyText}>
                                    Beğendiğin parçaları kalbe eklediğinde bu listede görünecek.
                                  </Text>
                                </View>
                              )
                            ) : blockedTracks.length > 0 ? (
                              <View style={styles.musicPreferenceList}>
                                {blockedTracks.map((track) => (
                                  <View key={track.id} style={styles.musicPreferenceItem}>
                                    <View style={styles.musicPreferenceArtwork}>
                                      {track.cover ? (
                                        <Image source={{ uri: track.cover }} style={styles.musicPreferenceArtworkImage} />
                                      ) : (
                                        <View style={styles.musicPreferenceArtworkFallback}>
                                          <IconSymbol name="music.note" size={18} color={Sky.textSubtle} />
                                        </View>
                                      )}
                                    </View>
                                    <View style={styles.musicPreferenceMeta}>
                                      <Text numberOfLines={1} style={styles.musicPreferenceTitle}>
                                        {track.title}
                                      </Text>
                                      <Text numberOfLines={1} style={styles.musicPreferenceSubtitle}>
                                        {track.artist}
                                      </Text>
                                    </View>
                                    <Pressable style={styles.musicPreferenceAction} onPress={() => unblockTrack(track.id)}>
                                      <IconSymbol name="trash" size={16} color={Sky.accent} />
                                      <Text style={styles.musicPreferenceActionText}>Engeli kaldır</Text>
                                    </Pressable>
                                  </View>
                                ))}
                              </View>
                            ) : (
                              <View style={styles.musicPreferenceEmptyCard}>
                                <Text style={styles.musicPreferenceEmptyTitle}>Henüz engellenen şarkın yok</Text>
                                <Text style={styles.musicPreferenceEmptyText}>
                                  Dinlemek istemediğin bir parçayı engellediğinde burada listelenecek.
                                </Text>
                              </View>
                            )}
                          </View>
                        ) : null}
                      </View>

                      <View style={styles.profileAccordionSection}>
                        <Pressable
                          style={styles.profileAccordionHeader}
                          onPress={() => toggleProfileSection('info')}>
                          <View style={styles.profileAccordionHeaderMain}>
                            <View style={styles.profileAccordionHeaderIcon}>
                              <IconSymbol name="house.fill" size={21} color={Sky.accent} />
                            </View>
                            <View style={styles.profileAccordionHeaderCopy}>
                              <Text style={styles.profileAccordionHeaderTitle}>Uygulama Bilgileri</Text>
                              <Text style={styles.profileAccordionHeaderText}>
                                Yardım, destek ve diğer bilgilere ulaş.
                              </Text>
                            </View>
                          </View>
                          <IconSymbol
                            name={expandedProfileSection === 'info' ? 'chevron.down' : 'chevron.right'}
                            size={22}
                            color={Sky.textMuted}
                          />
                        </Pressable>

                        {expandedProfileSection === 'info' ? (
                          <View style={styles.profileAccordionSimpleBody}>
                            <View style={styles.infoButtonList}>
                              {([
                                ['Yardım Merkezi', 'Müzik çalar kullanımı, oynatma sorunları ve uygulama ayarları hakkında yardım alın.', 'questionmark.circle.fill'],
                                ['Destek', 'Destek için: hemmuzikhemenmuzik@gmail.com', 'envelope.fill'],
                                ['Gizlilik Politikası', 'Uygulama, kullanıcı deneyimini iyileştirmek amacıyla bazı temel verileri kullanabilir. Kişisel bilgileriniz izniniz olmadan üçüncü kişilerle paylaşılmaz.', 'hand.raised.fill'],
                                ['Uygulama Sürümü', 'Güncel sürüm: 1.0.0\nSon güncelleme: Mayıs 2026', 'doc.text.fill'],
                              ] as [string, string, 'questionmark.circle.fill' | 'envelope.fill' | 'hand.raised.fill' | 'doc.text.fill'][]).map(([item, aciklama]) => (
                                <View
                                  key={item}
                                  style={styles.profileAccordionSimpleOption}>
                                  <View style={styles.profileAccordionOptionCopy}>
                                    <Text style={styles.profileAccordionOptionTitle}>{item}</Text>
                                    <Text style={styles.profileAccordionOptionText}>{aciklama}</Text>
                                  </View>
                                </View>
                              ))}
                            </View>
                          </View>
                        ) : null}
                      </View>
                    </View>
                  </View>

                  <View style={styles.accountFooter}>
                  <Pressable style={styles.accountActionButton} onPress={handleLogout}>
                    <Text style={styles.accountActionText}>Çıkış Yap</Text>
                  </Pressable>
                  </View>
                </View>
              ) : (
                <View style={styles.accountForm}>
                  <View style={styles.accountTabs}>
                    <Pressable
                      style={[styles.accountTab, accountMode === 'signin' && styles.accountTabActive]}
                      onPress={() => setAccountMode('signin')}>
                      <Text style={[styles.accountTabText, accountMode === 'signin' && styles.accountTabTextActive]}>
                        Giriş Yap
                      </Text>
                    </Pressable>
                    <Pressable
                      style={[styles.accountTab, accountMode === 'signup' && styles.accountTabActive]}
                      onPress={() => setAccountMode('signup')}>
                      <Text style={[styles.accountTabText, accountMode === 'signup' && styles.accountTabTextActive]}>
                        Üye Ol
                      </Text>
                    </Pressable>
                  </View>
                  {!isSupabaseConfigured ? (
                    <Text style={styles.accountSetupText}>
                      Supabase anahtarı eklenince gerçek üyelik aktif olacak. Şu an altyapı hazır.
                    </Text>
                  ) : null}
                  {!isSupabaseReady ? <Text style={styles.accountHint}>Hesap durumu yükleniyor...</Text> : null}
                  {accountMode === 'signup' ? (
                    <TextInput
                      value={usernameInput}
                      onChangeText={setUsernameInput}
                      autoCapitalize="none"
                      style={styles.playlistInput}
                      placeholder="Kullanıcı adı"
                      placeholderTextColor={Sky.textSubtle}
                    />
                  ) : null}
                  {accountMode === 'signin' ? (
                    <TextInput
                      value={usernameInput}
                      onChangeText={setUsernameInput}
                      autoCapitalize="none"
                      style={styles.playlistInput}
                      placeholder="Kullanıcı adı"
                      placeholderTextColor={Sky.textSubtle}
                    />
                  ) : (
                    <TextInput
                      value={emailInput}
                      onChangeText={setEmailInput}
                      autoCapitalize="none"
                      keyboardType="email-address"
                      style={styles.playlistInput}
                      placeholder="E-posta"
                      placeholderTextColor={Sky.textSubtle}
                    />
                  )}
                  <View style={styles.passwordInputWrap}>
                    <TextInput
                    value={passwordInput}
                    onChangeText={setPasswordInput}
                    secureTextEntry={!showAccountPassword}
                    autoCapitalize="none"
                    style={styles.passwordInput}
                    placeholder="Şifre"
                    placeholderTextColor={Sky.textSubtle}
                    />
                    <Pressable style={styles.passwordToggleButton} onPress={() => setShowAccountPassword((current) => !current)}>
                      <IconSymbol name={showAccountPassword ? 'eye' : 'eye.slash'} size={20} color={Sky.textMuted} />
                    </Pressable>
                  </View>
                  <Pressable
                    style={[styles.accountActionButton, isAccountBusy && styles.accountActionButtonDisabled]}
                    disabled={isAccountBusy}
                    onPress={accountMode === 'signup' ? handleSignUp : handleSignIn}>
                    <Text style={styles.accountActionText}>
                      {isAccountBusy ? 'Bekleyin...' : accountMode === 'signup' ? 'Üye Ol' : 'Giriş Yap'}
                    </Text>
                  </Pressable>
                </View>
              )}
              </ScrollView>
              </Animated.View>
            </GestureDetector>
          </View>
        </GestureHandlerRootView>
      </Modal>

      <Modal visible={settingsModalType !== null} transparent animationType="slide" onRequestClose={closeSettingsModal}>
        <GestureHandlerRootView style={styles.modalRoot}>
          <View style={styles.modalBackdrop}>
            <View style={styles.settingsSheet}>
              <Text style={styles.settingsWatermark}>
                {settingsModalType === 'password' ? '🔒' : settingsModalType === 'notifications' ? '🔔' : '🎨'}
              </Text>
              <View style={styles.settingsHeader}>
                <View style={styles.settingsHeaderSpacer} />
                <Text style={styles.settingsHeaderTitle}>
                  {settingsModalType === 'password'
                    ? 'Şifre Değiştir'
                    : settingsModalType === 'notifications'
                      ? 'Bildirim Ayarları'
                      : 'Tema Ayarları'}
                </Text>
                <Pressable style={styles.settingsHeaderButton} onPress={closeSettingsModal}>
                  <Text style={styles.settingsHeaderButtonText}>İptal</Text>
                </Pressable>
              </View>

              <ScrollView
                style={styles.settingsScroll}
                contentContainerStyle={styles.settingsScrollContent}
                showsVerticalScrollIndicator={false}>
              {settingsModalType === 'password' ? (
                <View style={styles.settingsContent}>
                  <View style={styles.passwordFieldWrap}>
                    <Text style={styles.settingsFieldLabel}>Eski Şifre</Text>
                    <View style={styles.passwordInputWrap}>
                      <TextInput
                        value={currentPasswordInput}
                        onChangeText={setCurrentPasswordInput}
                        secureTextEntry={!showCurrentPassword}
                        autoCapitalize="none"
                        style={styles.passwordInput}
                        placeholder="Eski şifreni yaz"
                        placeholderTextColor={Sky.textSubtle}
                      />
                      <Pressable style={styles.passwordToggleButton} onPress={() => setShowCurrentPassword((current) => !current)}>
                        <IconSymbol name={showCurrentPassword ? 'eye' : 'eye.slash'} size={20} color={Sky.textMuted} />
                      </Pressable>
                    </View>
                  </View>

                  <View style={styles.passwordFieldWrap}>
                    <Text style={styles.settingsFieldLabel}>Yeni Şifre</Text>
                    <View style={styles.passwordInputWrap}>
                      <TextInput
                        value={newPasswordInput}
                        onChangeText={setNewPasswordInput}
                        secureTextEntry={!showNewPassword}
                        autoCapitalize="none"
                        style={styles.passwordInput}
                        placeholder="Yeni şifreni yaz"
                        placeholderTextColor={Sky.textSubtle}
                      />
                      <Pressable style={styles.passwordToggleButton} onPress={() => setShowNewPassword((current) => !current)}>
                        <IconSymbol name={showNewPassword ? 'eye' : 'eye.slash'} size={20} color={Sky.textMuted} />
                      </Pressable>
                    </View>
                  </View>

                  <View style={styles.passwordFieldWrap}>
                    <Text style={styles.settingsFieldLabel}>Yeni Şifre Tekrar</Text>
                    <View style={styles.passwordInputWrap}>
                      <TextInput
                        value={confirmPasswordInput}
                        onChangeText={setConfirmPasswordInput}
                        secureTextEntry={!showConfirmPassword}
                        autoCapitalize="none"
                        style={styles.passwordInput}
                        placeholder="Yeni şifreni tekrar yaz"
                        placeholderTextColor={Sky.textSubtle}
                      />
                      <Pressable style={styles.passwordToggleButton} onPress={() => setShowConfirmPassword((current) => !current)}>
                        <IconSymbol name={showConfirmPassword ? 'eye' : 'eye.slash'} size={20} color={Sky.textMuted} />
                      </Pressable>
                    </View>
                  </View>

                  <Pressable
                    style={[styles.settingsSaveButton, isPasswordBusy && styles.accountActionButtonDisabled]}
                    disabled={isPasswordBusy}
                    onPress={savePasswordChange}>
                    <Text style={styles.settingsSaveButtonText}>{isPasswordBusy ? 'Kaydediliyor...' : 'Kaydet'}</Text>
                  </Pressable>
                </View>
              ) : null}

              {settingsModalType === 'notifications' ? (
                <View style={styles.settingsContent}>
                  {[
                    ['releases', 'Yeni Şarkı Haberleri', 'Takip ettiğin yayınlardan anında haber al.'],
                    ['playlists', 'Çalma Listesi Güncellemeleri', 'Listelerine gelen değişiklikleri göster.'],
                    ['reminders', 'Dinleme Hatırlatmaları', 'Uygulamaya dönmeni hatırlat.'],
                    ['recommendations', 'Keşfet Önerileri', 'Tarzına uygun seçimleri öne çıkar.'],
                    ['tips', 'İpuçları ve Duyurular', 'Yeni özellikleri kaçırma.'],
                  ].map(([key, title, description]) => {
                    const typedKey = key as keyof BildirimTercihleri;
                    const isEnabled = notificationDraft[typedKey];
                    return (
                      <Pressable
                        key={key}
                        style={[styles.notificationOptionRow, isEnabled && styles.notificationOptionRowActive]}
                        onPress={() =>
                          setNotificationDraft((current) => ({
                            ...current,
                            [typedKey]: !current[typedKey],
                          }))
                        }>
                        <View style={styles.notificationOptionCopy}>
                          <Text style={styles.notificationOptionTitle}>{title}</Text>
                          <Text style={styles.notificationOptionText}>{description}</Text>
                        </View>
                        <View style={[styles.notificationOptionBadge, isEnabled && styles.notificationOptionBadgeActive]}>
                          <Text style={[styles.notificationOptionBadgeText, isEnabled && styles.notificationOptionBadgeTextActive]}>
                            {isEnabled ? 'Açık' : 'Kapalı'}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}

                  <Pressable style={styles.settingsSaveButton} onPress={saveNotificationSettings}>
                    <Text style={styles.settingsSaveButtonText}>Kaydet</Text>
                  </Pressable>
                </View>
              ) : null}

              {settingsModalType === 'theme' ? (
                <View style={styles.settingsContent}>
                  <View style={styles.themeGrid}>
                    {SKY_THEME_OPTIONS.map((option) => {
                      const isSelected = themeDraftId === option.id;
                      return (
                        <Pressable
                          key={option.id}
                          style={[styles.themeCard, isSelected && styles.themeCardSelected]}
                          onPress={() => setThemeDraftId(option.id)}>
                          <View style={[styles.themePreview, option.id === 'default' && styles.themePreviewDefault]}>
                            {option.id === 'default' ? (
                              <View style={styles.themePreviewDefaultMark}>
                                <View style={styles.themePreviewDefaultSlash} />
                              </View>
                            ) : (
                              option.preview.map((color) => <View key={`${option.id}-${color}`} style={[styles.themeSwatch, { backgroundColor: color }]} />)
                            )}
                          </View>
                          <Text style={styles.themeCardTitle}>{option.label}</Text>
                          <Text style={styles.themeCardText}>{option.description}</Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  <Pressable style={styles.settingsSaveButton} onPress={saveThemeSettings}>
                    <Text style={styles.settingsSaveButtonText}>Kaydet</Text>
                  </Pressable>
                </View>
              ) : null}
              </ScrollView>
            </View>
          </View>
        </GestureHandlerRootView>
      </Modal>

      <Modal visible={isPlaylistModalOpen} transparent animationType="slide" onRequestClose={closePlaylistModal}>
        <GestureHandlerRootView style={styles.modalRoot}>
          <View style={styles.modalBackdrop}>
            <GestureDetector gesture={playlistPanGesture}>
              <Animated.View style={[styles.modalCard, playlistCardAnimatedStyle]}>
                <View style={styles.modalSwipeArea}>
                  <View style={styles.modalGrabber} />
                </View>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{editingPlaylistId ? 'Listeyi düzenle' : 'Çalma listesi oluştur'}</Text>
                <Pressable onPress={closePlaylistModal} style={styles.modalClose}>
                  <Text style={styles.modalCloseText}>Kapat</Text>
                </Pressable>
              </View>

              <TextInput
                value={playlistName}
                onChangeText={setPlaylistName}
                style={styles.playlistInput}
                placeholder="Liste adı"
                placeholderTextColor={Sky.textSubtle}
              />

              <Text style={styles.pickTitle}>Şarkı ekle</Text>
              <Animated.ScrollView
                style={styles.pickList}
                showsVerticalScrollIndicator={false}
                scrollEventThrottle={16}
                onScroll={playlistScrollHandler}>
                {visibleQueue.map((track) => {
                  const selected = selectedTrackIds.includes(track.id);
                  return (
                    <Pressable key={track.id} style={styles.pickRow} onPress={() => toggleSelectedTrack(track.id)}>
                      <Image source={{ uri: track.cover }} style={styles.pickCover} />
                      <View style={styles.pickText}>
                        <Text numberOfLines={1} style={styles.pickSongTitle}>
                          {track.title}
                        </Text>
                        <Text numberOfLines={1} style={styles.pickArtist}>
                          {track.artist}
                        </Text>
                      </View>
                      <View style={[styles.checkBox, selected && styles.checkBoxActive]}>
                        <Text style={styles.checkText}>{selected ? '✓' : ''}</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </Animated.ScrollView>

              <Pressable style={styles.savePlaylistButton} onPress={savePlaylist}>
                <Text style={styles.savePlaylistText}>{editingPlaylistId ? 'Kaydet' : 'Listeyi oluştur'}</Text>
              </Pressable>
              </Animated.View>
            </GestureDetector>
          </View>
        </GestureHandlerRootView>
      </Modal>

      <Modal visible={activePlaylist !== null} transparent animationType="slide" onRequestClose={closeActivePlaylist}>
        <GestureHandlerRootView style={styles.modalRoot}>
          <View style={styles.modalBackdrop}>
            <GestureDetector gesture={detailPanGesture}>
              <Animated.View style={[styles.detailCard, detailCardAnimatedStyle]}>
                <View style={styles.detailSwipeArea}>
                  <View style={styles.detailGrabber} />
                  <View style={styles.detailTop}>
                    <PlaylistArtwork
                      coverTracks={activePlaylist?.coverTracks ?? []}
                      style={styles.detailCoverLarge}
                      emptyIconName={activePlaylist?.id === 'default-favorites' ? 'heart.fill' : 'music.note.house.fill'}
                    />
                    <View style={styles.detailTitleBlock}>
                      <Text numberOfLines={1} style={styles.detailTitle}>
                        {activePlaylist?.title}
                      </Text>
                      <Text style={styles.detailSubtitle}>{activePlaylist?.subtitle}</Text>
                    </View>
                    <Pressable style={styles.detailClose} onPress={closeActivePlaylist}>
                      <Text style={styles.detailCloseText}>Kapat</Text>
                    </Pressable>
                  </View>
                </View>

                {activePlaylist && activePlaylistIsEditable ? (
                  <View style={styles.detailActions}>
                    <Pressable style={styles.detailActionButton} onPress={() => openEditPlaylistModal(activePlaylist)}>
                      <IconSymbol name="pencil" size={19} color={Sky.accent} />
                      <Text style={styles.detailActionText}>Düzenle</Text>
                    </Pressable>
                    <Pressable style={styles.detailActionButton} onPress={deleteActivePlaylist}>
                      <IconSymbol name="trash.fill" size={19} color={Sky.accent} />
                      <Text style={styles.detailActionText}>Sil</Text>
                    </Pressable>
                  </View>
                ) : null}

                {activePlaylistTracks.length > 0 ? (
                  <Pressable style={styles.playAllButton} onPress={playActivePlaylist}>
                    <IconSymbol name="play.fill" size={22} color={Sky.surface} />
                    <Text style={styles.playAllText}>Tümünü Çal</Text>
                  </Pressable>
                ) : null}

                <View style={styles.detailDivider} />

                <Animated.ScrollView
                  style={styles.detailList}
                  showsVerticalScrollIndicator={false}
                  scrollEventThrottle={16}
                  onScroll={detailScrollHandler}>
                  {activePlaylistTracks.length === 0 ? (
                    <View style={styles.emptyPlaylist}>
                      <Text style={styles.emptyPlaylistTitle}>Bu listede şarkı yok</Text>
                    </View>
                  ) : (
                    activePlaylistTracks.map(({ track, index }, rowIndex) => (
                      <View key={`${activePlaylist?.id}-${track.id}`} style={styles.detailRow}>
                        <Pressable style={styles.detailPlayableArea} onPress={() => playPlaylistTrack(index)}>
                          <Text style={styles.detailIndex}>{rowIndex + 1}</Text>
                          <Image source={{ uri: track.cover }} style={styles.detailCover} />
                          <View style={styles.detailText}>
                            <Text numberOfLines={1} style={styles.detailSongTitle}>
                              {track.title}
                            </Text>
                            <Text numberOfLines={1} style={styles.detailArtist}>
                              {track.artist}
                            </Text>
                          </View>
                          <Text style={styles.detailDuration}>{formatDuration(track.durationSec)}</Text>
                        </Pressable>
                        {activePlaylistIsEditable ? (
                          <View style={styles.detailRowTools}>
                            <Pressable
                              style={[styles.detailToolButton, rowIndex === 0 && styles.detailToolButtonDisabled]}
                              disabled={rowIndex === 0}
                              onPress={() => moveTrackInActivePlaylist(track.id, -1)}>
                              <IconSymbol
                                name="arrow.up"
                                size={18}
                                color={rowIndex === 0 ? Sky.textSubtle : Sky.text}
                              />
                            </Pressable>
                            <Pressable
                              style={[
                                styles.detailToolButton,
                                rowIndex === activePlaylistTracks.length - 1 && styles.detailToolButtonDisabled,
                              ]}
                              disabled={rowIndex === activePlaylistTracks.length - 1}
                              onPress={() => moveTrackInActivePlaylist(track.id, 1)}>
                              <IconSymbol
                                name="arrow.down"
                                size={18}
                                color={rowIndex === activePlaylistTracks.length - 1 ? Sky.textSubtle : Sky.text}
                              />
                            </Pressable>
                            <Pressable
                              style={styles.detailToolButton}
                              onPress={() => removeTrackFromActivePlaylist(track.id)}>
                              <IconSymbol name="trash.fill" size={18} color={Sky.accent} />
                            </Pressable>
                          </View>
                        ) : null}
                        <Pressable style={styles.detailPlayButton} onPress={() => playPlaylistTrack(index)}>
                          <IconSymbol name="play.fill" size={21} color={Sky.surface} />
                        </Pressable>
                      </View>
                    ))
                  )}
                </Animated.ScrollView>
              </Animated.View>
            </GestureDetector>
          </View>
        </GestureHandlerRootView>
      </Modal>

      <GirisGerekliModal
        visible={girisGerekliNedeni !== null}
        reason={girisGerekliNedeni ?? 'favorite'}
        onClose={girisGerekliModaliniKapat}
        onSignIn={() => openAccountModalForMode('signin')}
        onSignUp={() => openAccountModalForMode('signup')}
      />

      <Modal visible={accountFeedbackModal !== null} transparent animationType="fade" onRequestClose={closeAccountFeedbackModal}>
        <View style={styles.feedbackModalBackdrop}>
          <Pressable style={styles.feedbackModalDismiss} onPress={closeAccountFeedbackModal} />
          <View style={styles.feedbackModalCard}>
            <Text style={styles.feedbackModalWatermark}>{accountFeedbackModal?.watermark ?? '\u{1F3B5}'}</Text>
            <Pressable onPress={closeAccountFeedbackModal} style={styles.feedbackModalCloseButton}>
              <Text style={styles.feedbackModalCloseText}>X</Text>
            </Pressable>
            <Text style={styles.feedbackModalTitle}>{accountFeedbackModal?.title ?? ''}</Text>
            <Text style={styles.feedbackModalMessage}>{accountFeedbackModal?.message ?? ''}</Text>
            <Pressable style={styles.feedbackModalPrimaryButton} onPress={closeAccountFeedbackModal}>
              <Text style={styles.feedbackModalPrimaryText}>Tamam</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal visible={settingsFeedbackModal !== null} transparent animationType="fade" onRequestClose={closeSettingsFeedbackModal}>
        <View style={styles.feedbackModalBackdrop}>
          <Pressable style={styles.feedbackModalDismiss} onPress={closeSettingsFeedbackModal} />
          <View style={styles.feedbackModalCard}>
            <Text style={styles.feedbackModalWatermark}>{settingsFeedbackModal?.watermark ?? '\u{1F512}'}</Text>
            <Pressable onPress={closeSettingsFeedbackModal} style={styles.feedbackModalCloseButton}>
              <Text style={styles.feedbackModalCloseText}>X</Text>
            </Pressable>
            <Text style={styles.feedbackModalTitle}>{settingsFeedbackModal?.title ?? ''}</Text>
            <Text style={styles.feedbackModalMessage}>{settingsFeedbackModal?.message ?? ''}</Text>
            <Pressable style={styles.feedbackModalPrimaryButton} onPress={closeSettingsFeedbackModal}>
              <Text style={styles.feedbackModalPrimaryText}>Tamam</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal visible={playlistDeleteModal !== null} transparent animationType="fade" onRequestClose={closePlaylistDeleteModal}>
        <View style={styles.feedbackModalBackdrop}>
          <Pressable style={styles.feedbackModalDismiss} onPress={closePlaylistDeleteModal} />
          <View style={styles.feedbackModalCard}>
            <Text style={styles.feedbackModalWatermark}>{playlistDeleteModal?.watermark ?? '\u{1F5D1}'}</Text>
            <Pressable onPress={closePlaylistDeleteModal} style={styles.feedbackModalCloseButton}>
              <Text style={styles.feedbackModalCloseText}>X</Text>
            </Pressable>
            <Text style={styles.feedbackModalTitle}>{playlistDeleteModal?.title ?? ''}</Text>
            <Text style={styles.feedbackModalMessage}>{playlistDeleteModal?.message ?? ''}</Text>
            <View style={styles.feedbackModalButtonRow}>
              <Pressable style={styles.feedbackModalSecondaryButton} onPress={closePlaylistDeleteModal}>
                <Text style={styles.feedbackModalSecondaryText}>Vazgeç</Text>
              </Pressable>
              <Pressable style={[styles.feedbackModalPrimaryButton, styles.feedbackModalPrimaryButtonInline]} onPress={confirmDeletePlaylist}>
                <Text style={styles.feedbackModalPrimaryText}>Sil</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const createStyles = (themeKey: string) => {
  void themeKey;
  return StyleSheet.create({
  container: {
    paddingHorizontal: 18,
    paddingTop: 50,
    paddingBottom: 190,
    gap: 18,
    backgroundColor: Sky.page,
  },
  header: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 14,
  },
  headerText: {
    flex: 1,
    minWidth: 0,
  },
  greeting: {
    color: Sky.text,
    fontSize: 18,
    fontWeight: '900',
  },
  subtitle: {
    marginTop: 4,
    color: Sky.text,
    fontSize: 13,
    fontWeight: '600',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerIcon: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerAvatarImage: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
    overflow: 'hidden',
  },
  searchBar: {
    flex: 1,
    minHeight: 46,
    borderRadius: 8,
    backgroundColor: Sky.surfaceCard,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    color: Sky.text,
    fontSize: 15,
    fontWeight: '700',
    paddingVertical: 0,
  },
  cancelButton: {
    minWidth: 42,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    color: Sky.accent,
    fontSize: 13,
    fontWeight: '900',
  },
  sectionHeader: {
    marginTop: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  sectionTitle: {
    color: Sky.text,
    fontSize: 17,
    fontWeight: '900',
  },
  seeAll: {
    color: Sky.accent,
    fontSize: 12,
    fontWeight: '800',
  },
  cardRow: {
    flexDirection: 'row',
    gap: 12,
  },
  recentScrollContent: {
    gap: 12,
    paddingRight: 8,
  },
  emptyRecent: {
    minHeight: 96,
    borderRadius: 8,
    backgroundColor: Sky.surfaceCard,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  emptyRecentText: {
    color: Sky.textMuted,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  musicCard: {
    flex: 1,
    minWidth: 0,
  },
  recentMusicCard: {
    width: 118,
  },
  coverWrap: {
    width: '100%',
    aspectRatio: 1.18,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: Sky.pageDeep,
    position: 'relative',
    borderWidth: 1,
    borderColor: Sky.borderSoft,
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  smallPlay: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(90, 46, 14, 0.88)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    marginTop: 8,
    color: Sky.text,
    fontSize: 13,
    fontWeight: '900',
  },
  cardArtist: {
    marginTop: 2,
    color: Sky.text,
    fontSize: 11,
    fontWeight: '600',
  },
  searchSection: {
    gap: 12,
  },
  searchHistorySection: {
    gap: 12,
  },
  resultList: {
    gap: 10,
  },
  resultRow: {
    minHeight: 62,
    borderRadius: 8,
    backgroundColor: Sky.surfaceCard,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 9,
    gap: 10,
  },
  resultContent: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  resultCover: {
    width: 44,
    height: 44,
    borderRadius: 6,
    backgroundColor: Sky.pageDeep,
  },
  resultText: {
    flex: 1,
    minWidth: 0,
  },
  resultTitle: {
    color: Sky.text,
    fontSize: 14,
    fontWeight: '900',
  },
  resultArtist: {
    marginTop: 2,
    color: Sky.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  resultMeta: {
    color: Sky.textMuted,
    fontSize: 12,
    fontWeight: '800',
  },
  resultActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  resultDelete: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Sky.page,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultDeleteText: {
    color: Sky.accent,
    fontSize: 20,
    lineHeight: 20,
    fontWeight: '900',
  },
  resultHeart: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultHeartActive: {
    backgroundColor: Sky.accent,
  },
  emptySearch: {
    minHeight: 130,
    borderRadius: 8,
    backgroundColor: Sky.surfaceCard,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  emptySearchTitle: {
    color: Sky.text,
    fontSize: 16,
    fontWeight: '900',
  },
  emptySearchText: {
    marginTop: 4,
    color: Sky.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  createPlaylistButton: {
    minHeight: 32,
    borderRadius: 16,
    backgroundColor: Sky.accent,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    gap: 4,
  },
  createPlaylistText: {
    color: Sky.surface,
    fontSize: 12,
    fontWeight: '900',
  },
  playlistGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  playlistCard: {
    width: '48%',
    minHeight: 104,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: Sky.surfaceCard,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
    position: 'relative',
  },
  playlistCover: {
    width: '100%',
    height: '100%',
    position: 'absolute',
  },
  playlistArtworkBase: {
    overflow: 'hidden',
    backgroundColor: Sky.pageDeep,
  },
  playlistArtworkImage: {
    width: '100%',
    height: '100%',
  },
  playlistArtworkEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Sky.surfaceMuted,
  },
  playlistArtworkGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  playlistArtworkCell: {
    width: '50%',
    height: '50%',
  },
  playlistArtworkEmptyCell: {
    backgroundColor: Sky.surfaceMuted,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  playlistOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(90, 46, 14, 0.42)',
  },
  playlistText: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: 10,
  },
  playlistTitle: {
    color: Sky.surface,
    fontSize: 13,
    fontWeight: '900',
  },
  playlistSubtitle: {
    marginTop: 2,
    color: 'rgba(255,255,255,0.86)',
    fontSize: 11,
    fontWeight: '700',
  },
  accountProfileShell: {
    width: '100%',
    flex: 1,
    paddingTop: 12,
    justifyContent: 'space-between',
    gap: 20,
  },
  accountProfileMain: {
    gap: 20,
  },
  accountProfileHero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  accountProfileInfo: {
    flex: 1,
    justifyContent: 'center',
    gap: 8,
  },
  accountEyebrow: {
    color: Sky.textMuted,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  accountAvatarWrap: {
    width: 92,
    height: 92,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  accountAvatar: {
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: Sky.accent,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  accountAvatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarImageCrop: {
    width: '124%',
    height: '124%',
    marginLeft: '-15%',
    marginTop: '-12%',
  },
  avatarImageCompactCrop: {
    width: '126%',
    height: '126%',
    marginLeft: '-16%',
    marginTop: '-13%',
  },
  accountAvatarEdit: {
    position: 'absolute',
    right: 0,
    bottom: 4,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Sky.accent,
    borderWidth: 2,
    borderColor: Sky.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountName: {
    color: Sky.text,
    fontSize: 22,
    fontWeight: '900',
    lineHeight: 26,
    flexShrink: 1,
  },
  accountEmail: {
    color: Sky.textMuted,
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
    flexShrink: 1,
  },
  accountHint: {
    color: Sky.textMuted,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  accountStatusLine: {
    color: Sky.accent,
    fontSize: 11,
    fontWeight: '900',
    alignSelf: 'flex-start',
    backgroundColor: Sky.surfaceMuted,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  accountMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  accountDivider: {
    width: '100%',
    height: 1,
    backgroundColor: Sky.borderSoft,
  },
  accountSectionRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  accountSectionCopy: {
    flex: 1,
    gap: 4,
  },
  accountSectionTitle: {
    color: Sky.text,
    fontSize: 15,
    fontWeight: '900',
  },
  accountSectionText: {
    color: Sky.textMuted,
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 18,
  },
  accountSectionAction: {
    minHeight: 38,
    borderRadius: 999,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(255,138,0,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,138,0,0.22)',
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountSectionActionText: {
    color: Sky.accent,
    fontSize: 13,
    fontWeight: '900',
  },
  avatarPickerWrap: {
    gap: 12,
  },
  accountFooter: {
    width: '100%',
    paddingTop: 8,
  },
  profileAccordionStack: {
    gap: 12,
  },
  profileAccordionSection: {
    borderRadius: 22,
    backgroundColor: Sky.surface,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
    overflow: 'hidden',
    shadowColor: Sky.shadow,
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  profileAccordionHeader: {
    minHeight: 80,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  profileAccordionHeaderMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  profileAccordionHeaderIcon: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileAccordionHeaderCopy: {
    flex: 1,
    gap: 4,
    justifyContent: 'center',
  },
  profileAccordionHeaderTitle: {
    color: Sky.text,
    fontSize: 15,
    fontWeight: '900',
    lineHeight: 20,
  },
  profileAccordionHeaderText: {
    color: Sky.textMuted,
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 18,
  },
  profileAccordionBody: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    gap: 10,
    backgroundColor: Sky.surfaceMuted,
  },
  profileAccordionSimpleBody: {
    paddingHorizontal: 14,
    paddingBottom: 8,
    backgroundColor: Sky.surface,
  },
  profileAccordionOption: {
    minHeight: 72,
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: Sky.borderSoft,
  },
  profileAccordionOptionLast: {
    paddingBottom: 14,
  },
  profileAccordionOptionCard: {
    minHeight: 78,
    paddingHorizontal: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 20,
    backgroundColor: Sky.surface,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
    shadowColor: Sky.shadow,
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  profileAccordionSimpleOption: {
    minHeight: 64,
    paddingHorizontal: 2,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 0,
    borderBottomWidth: 1,
    borderBottomColor: Sky.borderSoft,
  },
  profileAccordionSimpleOptionLast: {
    borderBottomWidth: 0,
    paddingBottom: 10,
  },
  profileAccordionOptionCopy: {
    flex: 1,
    gap: 4,
    paddingRight: 4,
  },
  profileAccordionOptionTitle: {
    color: Sky.text,
    fontSize: 14,
    fontWeight: '900',
  },
  profileAccordionOptionText: {
    color: Sky.textMuted,
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 18,
  },
  accountInsightTabs: {
    minHeight: 42,
    borderRadius: 18,
    backgroundColor: Sky.surfaceCard,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
    flexDirection: 'row',
    padding: 4,
    gap: 4,
  },
  accountInsightTab: {
    flex: 1,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  accountInsightTabActive: {
    backgroundColor: Sky.accent,
  },
  accountInsightTabText: {
    color: Sky.textMuted,
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center',
  },
  accountInsightTabTextActive: {
    color: Sky.surface,
  },
  musicPreferenceSection: {
    gap: 12,
  },
  musicPreferenceHeader: {
    paddingBottom: 0,
    paddingTop: 0,
  },
  musicPreferenceBody: {
    gap: 14,
  },
  musicPreferenceTabs: {
    minHeight: 44,
    borderRadius: 999,
    backgroundColor: Sky.surfaceMuted,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
    flexDirection: 'row',
    padding: 4,
    gap: 4,
  },
  musicPreferenceTab: {
    flex: 1,
    minHeight: 36,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  musicPreferenceTabActive: {
    backgroundColor: Sky.accent,
    shadowColor: Sky.accent,
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  musicPreferenceTabText: {
    color: Sky.textMuted,
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'center',
  },
  musicPreferenceTabTextActive: {
    color: Sky.surface,
  },
  musicPreferenceList: {
    gap: 10,
  },
  musicPreferenceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 22,
    backgroundColor: Sky.surfaceCard,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  musicPreferenceFavoriteItem: {
    justifyContent: 'space-between',
  },
  musicPreferenceArtwork: {
    width: 48,
    height: 48,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: Sky.surfaceMuted,
  },
  musicPreferenceArtworkImage: {
    width: '100%',
    height: '100%',
  },
  musicPreferenceArtworkFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Sky.surfaceMuted,
  },
  musicPreferenceMeta: {
    flex: 1,
    gap: 3,
  },
  musicPreferenceFavoriteMeta: {
    flex: 1,
    gap: 4,
  },
  musicPreferenceTitle: {
    color: Sky.text,
    fontSize: 15,
    fontWeight: '900',
  },
  musicPreferenceFavoriteArtist: {
    color: Sky.text,
    fontSize: 15,
    fontWeight: '900',
  },
  musicPreferenceFavoriteTrack: {
    color: Sky.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  musicPreferenceSubtitle: {
    color: Sky.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  musicPreferenceBadge: {
    minHeight: 32,
    borderRadius: 999,
    backgroundColor: Sky.surfaceMuted,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  musicPreferenceBadgeText: {
    color: Sky.accent,
    fontSize: 11,
    fontWeight: '900',
  },
  musicPreferenceFavoriteAction: {
    minWidth: 58,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  musicPreferenceFavoriteActionText: {
    color: Sky.accent,
    fontSize: 11,
    fontWeight: '900',
  },
  musicPreferenceAction: {
    minWidth: 72,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  musicPreferenceActionText: {
    color: Sky.accent,
    fontSize: 11,
    fontWeight: '900',
    textAlign: 'center',
  },
  musicPreferenceEmptyCard: {
    borderRadius: 22,
    backgroundColor: Sky.surfaceCard,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
    paddingHorizontal: 16,
    paddingVertical: 18,
    gap: 6,
  },
  musicPreferenceEmptyTitle: {
    color: Sky.text,
    fontSize: 15,
    fontWeight: '900',
  },
  musicPreferenceEmptyText: {
    color: Sky.textMuted,
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 18,
  },
  preferenceList: {
    gap: 10,
  },
  preferenceCard: {
    borderRadius: 18,
    backgroundColor: Sky.surfaceCard,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 6,
  },
  preferenceTitle: {
    color: Sky.text,
    fontSize: 14,
    fontWeight: '900',
  },
  preferenceText: {
    color: Sky.textMuted,
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 18,
  },
  inlinePreferenceButton: {
    alignSelf: 'flex-start',
    minHeight: 32,
    borderRadius: 999,
    backgroundColor: Sky.page,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlinePreferenceButtonText: {
    color: Sky.accent,
    fontSize: 12,
    fontWeight: '900',
  },
  preferenceEmptyCard: {
    borderRadius: 18,
    backgroundColor: Sky.surfaceCard,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
    paddingHorizontal: 16,
    paddingVertical: 18,
    gap: 6,
  },
  preferenceEmptyTitle: {
    color: Sky.text,
    fontSize: 15,
    fontWeight: '900',
  },
  preferenceEmptyText: {
    color: Sky.textMuted,
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 18,
  },
  infoButtonList: {
    gap: 0,
  },
  avatarPickerCard: {
    width: '100%',
    paddingTop: 2,
    gap: 12,
  },
  avatarPickerTitle: {
    color: Sky.text,
    fontSize: 15,
    fontWeight: '900',
  },
  avatarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  avatarOption: {
    width: '18.4%',
    aspectRatio: 1,
    borderRadius: 999,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
    position: 'relative',
    backgroundColor: Sky.pageDeep,
  },
  avatarOptionNone: {
    opacity: 0.72,
  },
  avatarOptionSelected: {
    borderColor: Sky.accent,
  },
  avatarOptionImage: {
    width: '100%',
    height: '100%',
  },
  avatarSelectedBadge: {
    position: 'absolute',
    bottom: 1,
    right: 1,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Sky.accent,
    borderWidth: 1.5,
    borderColor: Sky.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarSelectedBadgeText: {
    color: Sky.surface,
    fontSize: 11,
    fontWeight: '900',
    lineHeight: 12,
  },
  avatarEmptyOption: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Sky.surfaceMuted,
  },
  avatarEmptyCircle: {
    width: '62%',
    height: '62%',
    borderRadius: 999,
    borderWidth: 3,
    borderColor: Sky.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEmptyCircleCompact: {
    width: '64%',
    height: '64%',
    borderWidth: 2,
  },
  avatarEmptyPersonIcon: {
    position: 'absolute',
  },
  avatarEmptySlash: {
    width: '78%',
    height: 4,
    borderRadius: 999,
    backgroundColor: Sky.textMuted,
    transform: [{ rotate: '-42deg' }],
  },
  avatarEmptySlashCompact: {
    height: 3,
  },
  avatarSavingText: {
    color: Sky.accent,
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center',
  },
  accountForm: {
    width: '100%',
    gap: 12,
  },
  accountTabs: {
    minHeight: 44,
    borderRadius: 8,
    backgroundColor: Sky.surfaceCard,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
    flexDirection: 'row',
    padding: 4,
    gap: 4,
  },
  accountTab: {
    flex: 1,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountTabActive: {
    backgroundColor: Sky.accent,
  },
  accountTabText: {
    color: Sky.textMuted,
    fontSize: 13,
    fontWeight: '800',
  },
  accountTabTextActive: {
    color: Sky.surface,
  },
  accountSetupText: {
    color: Sky.textMuted,
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 18,
  },
  accountActionButton: {
    width: '100%',
    minHeight: 48,
    borderRadius: 8,
    backgroundColor: Sky.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountActionButtonDisabled: {
    opacity: 0.7,
  },
  accountActionText: {
    color: Sky.surface,
    fontSize: 15,
    fontWeight: '900',
  },
  feedbackModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(90, 46, 14, 0.24)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  feedbackModalDismiss: {
    ...StyleSheet.absoluteFillObject,
  },
  feedbackModalCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 24,
    paddingTop: 24,
    paddingRight: 22,
    paddingBottom: 20,
    paddingLeft: 22,
    overflow: 'hidden',
    backgroundColor: Sky.surfaceCard,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
    shadowColor: Sky.shadow,
    shadowOpacity: 0.2,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 12 },
    elevation: 10,
  },
  feedbackModalWatermark: {
    position: 'absolute',
    right: -8,
    bottom: -14,
    fontSize: 118,
    opacity: 0.12,
  },
  feedbackModalCloseButton: {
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
  feedbackModalCloseText: {
    color: Sky.textMuted,
    fontSize: 15,
    fontWeight: '900',
  },
  feedbackModalTitle: {
    color: Sky.text,
    fontSize: 22,
    fontWeight: '900',
    marginRight: 36,
  },
  feedbackModalMessage: {
    color: Sky.textMuted,
    fontSize: 15,
    lineHeight: 22,
    marginTop: 10,
    marginRight: 12,
  },
  feedbackModalButtonRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 22,
  },
  feedbackModalSecondaryButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Sky.surfaceMuted,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
    paddingHorizontal: 14,
  },
  feedbackModalSecondaryText: {
    color: Sky.text,
    fontSize: 14,
    fontWeight: '900',
  },
  feedbackModalPrimaryButton: {
    minHeight: 46,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Sky.accent,
    paddingHorizontal: 14,
    marginTop: 22,
  },
  feedbackModalPrimaryButtonInline: {
    flex: 1,
    marginTop: 0,
  },
  feedbackModalPrimaryText: {
    color: Sky.surface,
    fontSize: 14,
    fontWeight: '900',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.36)',
    justifyContent: 'flex-end',
  },
  modalRoot: {
    flex: 1,
  },
  accountBackdrop: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.36)',
    justifyContent: 'flex-end',
  },
  accountBackdropDismiss: {
    flex: 1,
  },
  accountDrawer: {
    height: '100%',
    backgroundColor: Sky.surface,
    borderTopLeftRadius: 22,
    borderBottomLeftRadius: 22,
    borderLeftWidth: 1,
    borderLeftColor: Sky.borderSoft,
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 18,
    shadowColor: Sky.shadow,
    shadowOpacity: 0.22,
    shadowRadius: 26,
    shadowOffset: { width: -8, height: 0 },
    elevation: 14,
  },
  accountDrawerScroll: {
    flex: 1,
  },
  accountDrawerContent: {
    flexGrow: 1,
    paddingBottom: 32,
  },
  settingsSheet: {
    maxHeight: '82%',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    backgroundColor: Sky.surfaceCard,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 22,
    overflow: 'hidden',
  },
  settingsWatermark: {
    position: 'absolute',
    right: -8,
    bottom: -18,
    fontSize: 120,
    opacity: 0.12,
  },
  settingsHeader: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  settingsHeaderButton: {
    minWidth: 52,
    minHeight: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsHeaderSpacer: {
    minWidth: 52,
    minHeight: 34,
  },
  settingsHeaderButtonText: {
    color: Sky.accent,
    fontSize: 13,
    fontWeight: '900',
  },
  settingsHeaderTitle: {
    flex: 1,
    color: Sky.text,
    fontSize: 17,
    fontWeight: '900',
    textAlign: 'center',
  },
  settingsContent: {
    gap: 12,
    paddingTop: 12,
  },
  settingsScroll: {
    marginTop: 6,
  },
  settingsScrollContent: {
    paddingBottom: 14,
  },
  settingsFieldLabel: {
    color: Sky.text,
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 6,
  },
  passwordFieldWrap: {
    gap: 4,
  },
  passwordInputWrap: {
    minHeight: 48,
    borderRadius: 16,
    backgroundColor: Sky.surface,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
    paddingLeft: 12,
    paddingRight: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  passwordInput: {
    flex: 1,
    minWidth: 0,
    color: Sky.text,
    fontSize: 14,
    fontWeight: '700',
  },
  passwordToggleButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsSaveButton: {
    minHeight: 48,
    borderRadius: 18,
    backgroundColor: Sky.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  settingsSaveButtonText: {
    color: Sky.surface,
    fontSize: 14,
    fontWeight: '900',
  },
  notificationOptionRow: {
    borderRadius: 18,
    backgroundColor: Sky.surface,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  notificationOptionRowActive: {
    borderColor: Sky.accent,
  },
  notificationOptionCopy: {
    flex: 1,
    gap: 4,
  },
  notificationOptionTitle: {
    color: Sky.text,
    fontSize: 14,
    fontWeight: '900',
  },
  notificationOptionText: {
    color: Sky.textMuted,
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 17,
  },
  notificationOptionBadge: {
    minWidth: 56,
    minHeight: 30,
    borderRadius: 999,
    backgroundColor: Sky.page,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  notificationOptionBadgeActive: {
    backgroundColor: Sky.accent,
  },
  notificationOptionBadgeText: {
    color: Sky.text,
    fontSize: 11,
    fontWeight: '900',
  },
  notificationOptionBadgeTextActive: {
    color: Sky.surface,
  },
  themeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  themeCard: {
    width: '31.5%',
    borderRadius: 18,
    backgroundColor: Sky.surface,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 12,
    gap: 8,
  },
  themeCardSelected: {
    borderColor: Sky.accent,
    shadowColor: Sky.shadow,
    shadowOpacity: 0.14,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  themePreview: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 14,
    backgroundColor: Sky.surfaceMuted,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  themePreviewDefault: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Sky.surfaceMuted,
  },
  themePreviewDefaultMark: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: Sky.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themePreviewDefaultSlash: {
    width: 28,
    height: 3,
    borderRadius: 999,
    backgroundColor: Sky.textMuted,
    transform: [{ rotate: '-42deg' }],
  },
  themeSwatch: {
    flex: 1,
    height: '100%',
  },
  themeCardTitle: {
    color: Sky.text,
    fontSize: 12,
    fontWeight: '900',
  },
  themeCardText: {
    color: Sky.textMuted,
    fontSize: 10,
    fontWeight: '700',
    lineHeight: 14,
  },
  modalCard: {
    maxHeight: '88%',
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    backgroundColor: Sky.page,
    padding: 18,
    gap: 14,
  },
  modalSwipeArea: {
    alignItems: 'center',
    marginTop: -4,
    marginBottom: -2,
  },
  modalGrabber: {
    width: 48,
    height: 5,
    borderRadius: 999,
    backgroundColor: Sky.border,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  modalTitle: {
    color: Sky.text,
    fontSize: 18,
    fontWeight: '900',
  },
  modalClose: {
    minHeight: 32,
    justifyContent: 'center',
  },
  modalCloseText: {
    color: Sky.accent,
    fontSize: 13,
    fontWeight: '900',
  },
  playlistInput: {
    minHeight: 48,
    borderRadius: 8,
    backgroundColor: Sky.surfaceCard,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
    color: Sky.text,
    paddingHorizontal: 12,
    fontSize: 15,
    fontWeight: '700',
  },
  pickTitle: {
    color: Sky.text,
    fontSize: 15,
    fontWeight: '900',
  },
  pickList: {
    maxHeight: 330,
  },
  pickRow: {
    minHeight: 58,
    borderRadius: 8,
    backgroundColor: Sky.surfaceCard,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    gap: 10,
    marginBottom: 9,
  },
  pickCover: {
    width: 42,
    height: 42,
    borderRadius: 6,
    backgroundColor: Sky.pageDeep,
  },
  pickText: {
    flex: 1,
    minWidth: 0,
  },
  pickSongTitle: {
    color: Sky.text,
    fontSize: 14,
    fontWeight: '900',
  },
  pickArtist: {
    marginTop: 2,
    color: Sky.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  checkBox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: Sky.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBoxActive: {
    backgroundColor: Sky.accent,
    borderColor: Sky.accent,
  },
  checkText: {
    color: Sky.surface,
    fontSize: 16,
    fontWeight: '900',
  },
  savePlaylistButton: {
    minHeight: 48,
    borderRadius: 8,
    backgroundColor: Sky.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  savePlaylistText: {
    color: Sky.surface,
    fontSize: 15,
    fontWeight: '900',
  },
  detailCard: {
    maxHeight: '82%',
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    backgroundColor: Sky.page,
    padding: 16,
  },
  detailSwipeArea: {
    paddingTop: 2,
  },
  detailGrabber: {
    alignSelf: 'center',
    width: 48,
    height: 5,
    borderRadius: 3,
    backgroundColor: Sky.border,
    marginBottom: 10,
  },
  detailTop: {
    minHeight: 80,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  detailCoverLarge: {
    width: 64,
    height: 64,
    borderRadius: 8,
    backgroundColor: Sky.pageDeep,
  },
  detailTitleBlock: {
    flex: 1,
    minWidth: 0,
  },
  detailTitle: {
    color: Sky.text,
    fontSize: 19,
    fontWeight: '900',
  },
  detailSubtitle: {
    marginTop: 4,
    color: Sky.textMuted,
    fontSize: 13,
    fontWeight: '800',
  },
  detailClose: {
    minHeight: 34,
    justifyContent: 'center',
  },
  detailCloseText: {
    color: Sky.accent,
    fontSize: 13,
    fontWeight: '900',
  },
  detailActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  detailActionButton: {
    flex: 1,
    minHeight: 40,
    borderRadius: 8,
    backgroundColor: Sky.surfaceCard,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  detailActionText: {
    color: Sky.text,
    fontSize: 13,
    fontWeight: '900',
  },
  playAllButton: {
    minHeight: 44,
    borderRadius: 8,
    backgroundColor: Sky.accent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 8,
  },
  playAllText: {
    color: Sky.surface,
    fontSize: 14,
    fontWeight: '900',
  },
  detailDivider: {
    height: 1,
    backgroundColor: Sky.borderSoft,
    marginVertical: 12,
  },
  detailList: {
    maxHeight: 430,
  },
  detailRow: {
    minHeight: 66,
    borderRadius: 8,
    backgroundColor: Sky.surfaceCard,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    gap: 9,
    marginBottom: 10,
  },
  detailPlayableArea: {
    flex: 1,
    minWidth: 0,
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  detailIndex: {
    width: 20,
    textAlign: 'center',
    color: Sky.textMuted,
    fontSize: 12,
    fontWeight: '900',
  },
  detailCover: {
    width: 46,
    height: 46,
    borderRadius: 6,
    backgroundColor: Sky.pageDeep,
  },
  detailText: {
    flex: 1,
    minWidth: 0,
  },
  detailSongTitle: {
    color: Sky.text,
    fontSize: 14,
    fontWeight: '900',
  },
  detailArtist: {
    marginTop: 2,
    color: Sky.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  detailDuration: {
    color: Sky.textMuted,
    fontSize: 12,
    fontWeight: '800',
  },
  detailRowTools: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  detailToolButton: {
    width: 27,
    height: 34,
    borderRadius: 8,
    backgroundColor: Sky.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailToolButtonDisabled: {
    opacity: 0.42,
  },
  detailPlayButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Sky.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyPlaylist: {
    minHeight: 150,
    borderRadius: 8,
    backgroundColor: Sky.surfaceCard,
    borderWidth: 1,
    borderColor: Sky.borderSoft,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  emptyPlaylistTitle: {
    color: Sky.text,
    fontSize: 16,
    fontWeight: '900',
    textAlign: 'center',
  },
  });
};
