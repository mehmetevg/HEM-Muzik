import { applySkyTheme, type ThemeId } from '@/constants/theme';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { MuzikOynaticiMakinesi } from '@/state/player-state-machine';
import { PlayerSnapshot as OynaticiAnlikDurumu, Playlist as CalmaListesi } from '@/types/player';
import { resolveAudioUrl } from '@/utils/resolve-audio-url';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system/legacy';
import { User } from '@supabase/supabase-js';
import { createContext, PropsWithChildren, useContext, useEffect, useMemo, useRef, useState } from 'react';

type KimlikIslemSonucu = {
  success: boolean;
  message?: string;
  requiresEmailConfirmation?: boolean;
};

export type BildirimTercihleri = {
  releases: boolean;
  playlists: boolean;
  reminders: boolean;
  recommendations: boolean;
  tips: boolean;
};

export type NotificationPreferences = BildirimTercihleri;

type MuzikOynaticiBaglamDegeri = {
  snapshot: OynaticiAnlikDurumu;
  favoriteTrackIds: string[];
  recentTrackIds: string[];
  searchTrackIds: string[];
  currentUsername: string | null;
  currentUserEmail: string | null;
  currentAvatarId: string | null;
  isLoggedIn: boolean;
  isSupabaseReady: boolean;
  activeThemeId: ThemeId;
  notificationPreferences: BildirimTercihleri;
  blockedTrackIds: string[];
  playlists: CalmaListesi[];
  play: () => void;
  pause: () => void;
  togglePlayback: () => void;
  toggleShuffle: () => void;
  toggleRepeat: () => void;
  toggleFavorite: (trackId: string) => void;
  isFavorite: (trackId: string) => boolean;
  createPlaylist: (title: string, trackIds: string[]) => void;
  updatePlaylist: (playlistId: string, title: string, trackIds: string[]) => void;
  deletePlaylist: (playlistId: string) => void;
  volume: number;
  setVolume: (volume: number) => void;
  next: () => void;
  previous: () => void;
  selectTrack: (index: number, playbackOrder?: number[]) => void;
  seekTo: (seconds: number) => void;
  addSearchTrack: (trackId: string) => void;
  removeSearchTrack: (trackId: string) => void;
  clearSearchHistory: () => void;
  signIn: (username: string, password: string) => Promise<KimlikIslemSonucu>;
  signUp: (username: string, email: string, password: string) => Promise<KimlikIslemSonucu>;
  changePassword: (currentPassword: string, nextPassword: string) => Promise<KimlikIslemSonucu>;
  updateAvatar: (avatarId: string | null) => Promise<KimlikIslemSonucu>;
  updateNotificationPreferences: (next: Partial<BildirimTercihleri>) => void;
  setAppTheme: (themeId: ThemeId) => void;
  blockTrack: (trackId: string) => void;
  unblockTrack: (trackId: string) => void;
  isTrackBlocked: (trackId: string) => boolean;
  logout: () => Promise<void>;
};

type PlayerContextValue = MuzikOynaticiBaglamDegeri;

type KaliciMisafirKutuphanesi = {
  guestFavoriteTrackIds: string[];
  guestPlaylists: CalmaListesi[];
  recentTrackIds: string[];
  searchTrackIds: string[];
  blockedTrackIds: string[];
  activeThemeId: ThemeId;
  notificationPreferences: BildirimTercihleri;
};

type UzakKutuphaneSatiri = {
  favorite_track_ids: string[] | null;
  playlists: unknown;
};

type KullaniciAdiSorguSatiri = {
  email: string;
};

type ProfilSatiri = {
  username: string | null;
  email: string | null;
};

const MuzikOynaticiBaglami = createContext<MuzikOynaticiBaglamDegeri | null>(null);
const KUTUPHANE_DEPOLAMA_DOSYASI = FileSystem.documentDirectory
  ? `${FileSystem.documentDirectory}music-player-library.json`
  : null;
const KIMLIK_DOGRULAMA_YONLENDIRME_ADRESI = 'https://mehmetevgincan.xyz';
const VARSAYILAN_TEMA_KIMLIGI: ThemeId = 'default';
const VARSAYILAN_BILDIRIM_TERCIHLERI: BildirimTercihleri = {
  releases: true,
  playlists: true,
  reminders: true,
  recommendations: false,
  tips: true,
};

function kayitMi(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function calmaListeleriniDuzenle(value: unknown, gecerliSarkiKimlikleri: Set<string>): CalmaListesi[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((playlist): CalmaListesi[] => {
    if (!kayitMi(playlist)) return [];
    if (typeof playlist.id !== 'string' || typeof playlist.title !== 'string') return [];
    if (!Array.isArray(playlist.trackIds)) return [];

    const trackIds = playlist.trackIds.filter(
      (trackId): trackId is string => typeof trackId === 'string' && gecerliSarkiKimlikleri.has(trackId)
    );

    return [
      {
        id: playlist.id,
        title: playlist.title,
        trackIds,
        createdAt: typeof playlist.createdAt === 'number' ? playlist.createdAt : Date.now(),
      },
    ];
  });
}

function misafirKutuphanesiniDuzenle(value: unknown, gecerliSarkiKimlikleri: Set<string>): KaliciMisafirKutuphanesi {
  if (!kayitMi(value)) {
    return {
      guestFavoriteTrackIds: [],
      guestPlaylists: [],
      recentTrackIds: [],
      searchTrackIds: [],
      blockedTrackIds: [],
      activeThemeId: VARSAYILAN_TEMA_KIMLIGI,
      notificationPreferences: VARSAYILAN_BILDIRIM_TERCIHLERI,
    };
  }

  const legacyFavoriteTrackIds = Array.isArray(value.favoriteTrackIds) ? value.favoriteTrackIds : [];
  const guestFavoriteSource = Array.isArray(value.guestFavoriteTrackIds) ? value.guestFavoriteTrackIds : legacyFavoriteTrackIds;
  const guestFavoriteTrackIds = guestFavoriteSource.filter(
    (id): id is string => typeof id === 'string' && gecerliSarkiKimlikleri.has(id)
  );

  const recentTrackIds = Array.isArray(value.recentTrackIds)
    ? value.recentTrackIds.filter((id): id is string => typeof id === 'string' && gecerliSarkiKimlikleri.has(id))
    : [];

  const searchTrackIds = Array.isArray(value.searchTrackIds)
    ? value.searchTrackIds.filter((id): id is string => typeof id === 'string' && gecerliSarkiKimlikleri.has(id))
    : [];

  const blockedTrackIds = Array.isArray(value.blockedTrackIds)
    ? value.blockedTrackIds.filter((id): id is string => typeof id === 'string' && gecerliSarkiKimlikleri.has(id))
    : [];

  const guestPlaylists = calmaListeleriniDuzenle(
    Array.isArray(value.guestPlaylists) ? value.guestPlaylists : value.playlists,
    gecerliSarkiKimlikleri
  );

  const themeCandidate = typeof value.activeThemeId === 'string' ? value.activeThemeId : VARSAYILAN_TEMA_KIMLIGI;
  const activeThemeId = (themeCandidate || VARSAYILAN_TEMA_KIMLIGI) as ThemeId;
  const notificationSource = kayitMi(value.notificationPreferences) ? value.notificationPreferences : {};
  const notificationPreferences: BildirimTercihleri = {
    releases: typeof notificationSource.releases === 'boolean' ? notificationSource.releases : VARSAYILAN_BILDIRIM_TERCIHLERI.releases,
    playlists: typeof notificationSource.playlists === 'boolean' ? notificationSource.playlists : VARSAYILAN_BILDIRIM_TERCIHLERI.playlists,
    reminders: typeof notificationSource.reminders === 'boolean' ? notificationSource.reminders : VARSAYILAN_BILDIRIM_TERCIHLERI.reminders,
    recommendations:
      typeof notificationSource.recommendations === 'boolean'
        ? notificationSource.recommendations
        : VARSAYILAN_BILDIRIM_TERCIHLERI.recommendations,
    tips: typeof notificationSource.tips === 'boolean' ? notificationSource.tips : VARSAYILAN_BILDIRIM_TERCIHLERI.tips,
  };

  return {
    guestFavoriteTrackIds: [...new Set(guestFavoriteTrackIds)],
    guestPlaylists,
    recentTrackIds: [...new Set(recentTrackIds)],
    searchTrackIds: [...new Set(searchTrackIds)].slice(0, 5),
    blockedTrackIds: [...new Set(blockedTrackIds)],
    activeThemeId,
    notificationPreferences,
  };
}

function uzakKutuphaneyiDuzenle(value: UzakKutuphaneSatiri | null, gecerliSarkiKimlikleri: Set<string>) {
  const favoriteTrackIds = Array.isArray(value?.favorite_track_ids)
    ? value!.favorite_track_ids.filter((id): id is string => typeof id === 'string' && gecerliSarkiKimlikleri.has(id))
    : [];

  return {
    favoriteTrackIds: [...new Set(favoriteTrackIds)],
    playlists: calmaListeleriniDuzenle(value?.playlists, gecerliSarkiKimlikleri),
  };
}

function calmaListeleriniSerilestir(playlists: CalmaListesi[]) {
  return playlists.map((playlist) => ({
    id: playlist.id,
    title: playlist.title,
    trackIds: playlist.trackIds,
    createdAt: playlist.createdAt,
  }));
}

function sarkiyiCalmaListelerindenKaldir(playlists: CalmaListesi[], trackId: string) {
  return playlists.map((playlist) => ({
    ...playlist,
    trackIds: playlist.trackIds.filter((id) => id !== trackId),
  }));
}

export function MuzikOynaticiSaglayicisi({ children }: PropsWithChildren) {
  const makineRef = useRef(new MuzikOynaticiMakinesi());
  const sesRef = useRef<Audio.Sound | null>(null);
  const yuklenenSarkiKimligiRef = useRef<string | null>(null);
  const yuklemeNesliRef = useRef(0);
  const kutuphaneYuklendiMiRef = useRef(false);
  const mevcutKullaniciKimligiRef = useRef<string | null>(null);
  const sonDinlenenSarkiKimligiRef = useRef<string | null>(null);
  const misafirFavoriSarkiKimlikleriRef = useRef<string[]>([]);
  const misafirCalmaListeleriRef = useRef<CalmaListesi[]>([]);
  const favoriSarkiKimlikleriRef = useRef<string[]>([]);
  const calmaListeleriRef = useRef<CalmaListesi[]>([]);
  const [anlikDurum, setAnlikDurum] = useState<OynaticiAnlikDurumu>(makineRef.current.anlikDurumuGetir());
  const [misafirFavoriSarkiKimlikleri, setMisafirFavoriSarkiKimlikleri] = useState<string[]>([]);
  const [misafirCalmaListeleri, setMisafirCalmaListeleri] = useState<CalmaListesi[]>([]);
  const [favoriSarkiKimlikleri, setFavoriSarkiKimlikleri] = useState<string[]>([]);
  const [sonDinlenenSarkiKimlikleri, setSonDinlenenSarkiKimlikleri] = useState<string[]>([]);
  const [aramaSarkiKimlikleri, setAramaSarkiKimlikleri] = useState<string[]>([]);
  const [mevcutKullaniciAdi, setMevcutKullaniciAdi] = useState<string | null>(null);
  const [mevcutKullaniciEpostasi, setMevcutKullaniciEpostasi] = useState<string | null>(null);
  const [mevcutAvatarKimligi, setMevcutAvatarKimligi] = useState<string | null>(null);
  const [supabaseHazirMi, setSupabaseHazirMi] = useState(!isSupabaseConfigured);
  const [aktifTemaKimligi, setAktifTemaKimligi] = useState<ThemeId>(VARSAYILAN_TEMA_KIMLIGI);
  const [bildirimTercihleri, setBildirimTercihleri] = useState<BildirimTercihleri>(
    VARSAYILAN_BILDIRIM_TERCIHLERI
  );
  const [engellenenSarkiKimlikleri, setEngellenenSarkiKimlikleri] = useState<string[]>([]);
  const [calmaListeleri, setCalmaListeleri] = useState<CalmaListesi[]>([]);
  const [sesDuzeyi, setSesDuzeyi] = useState(0.68);

  const machineRef = makineRef;
  const soundRef = sesRef;
  const loadedTrackIdRef = yuklenenSarkiKimligiRef;
  const loadGenerationRef = yuklemeNesliRef;
  const hasLoadedLibraryRef = kutuphaneYuklendiMiRef;
  const currentUserIdRef = mevcutKullaniciKimligiRef;
  const lastRecentTrackIdRef = sonDinlenenSarkiKimligiRef;
  const guestFavoriteTrackIdsRef = misafirFavoriSarkiKimlikleriRef;
  const guestPlaylistsRef = misafirCalmaListeleriRef;
  const favoriteTrackIdsRef = favoriSarkiKimlikleriRef;
  const playlistsRef = calmaListeleriRef;
  const snapshot = anlikDurum;
  const setSnapshot = setAnlikDurum;
  const guestFavoriteTrackIds = misafirFavoriSarkiKimlikleri;
  const setGuestFavoriteTrackIds = setMisafirFavoriSarkiKimlikleri;
  const guestPlaylists = misafirCalmaListeleri;
  const setGuestPlaylists = setMisafirCalmaListeleri;
  const favoriteTrackIds = favoriSarkiKimlikleri;
  const setFavoriteTrackIds = setFavoriSarkiKimlikleri;
  const recentTrackIds = sonDinlenenSarkiKimlikleri;
  const setRecentTrackIds = setSonDinlenenSarkiKimlikleri;
  const searchTrackIds = aramaSarkiKimlikleri;
  const setSearchTrackIds = setAramaSarkiKimlikleri;
  const currentUsername = mevcutKullaniciAdi;
  const setCurrentUsername = setMevcutKullaniciAdi;
  const currentUserEmail = mevcutKullaniciEpostasi;
  const setCurrentUserEmail = setMevcutKullaniciEpostasi;
  const currentAvatarId = mevcutAvatarKimligi;
  const setCurrentAvatarId = setMevcutAvatarKimligi;
  const isSupabaseReady = supabaseHazirMi;
  const setIsSupabaseReady = setSupabaseHazirMi;
  const activeThemeId = aktifTemaKimligi;
  const setActiveThemeIdState = setAktifTemaKimligi;
  const notificationPreferences = bildirimTercihleri;
  const setNotificationPreferencesState = setBildirimTercihleri;
  const blockedTrackIds = engellenenSarkiKimlikleri;
  const setBlockedTrackIds = setEngellenenSarkiKimlikleri;
  const playlists = calmaListeleri;
  const setPlaylists = setCalmaListeleri;
  const volume = sesDuzeyi;
  const setVolumeState = setSesDuzeyi;

  const applyGuestLibrary = (nextFavorites: string[], nextPlaylists: CalmaListesi[]) => {
    setGuestFavoriteTrackIds(nextFavorites);
    setGuestPlaylists(nextPlaylists);
    setFavoriteTrackIds(nextFavorites);
    setPlaylists(nextPlaylists);
  };

  const saveRemoteLibrary = async (userId: string, nextFavorites: string[], nextPlaylists: CalmaListesi[]) => {
    if (!supabase) return;

    await supabase.from('user_libraries').upsert(
      {
        user_id: userId,
        favorite_track_ids: nextFavorites,
        playlists: calmaListeleriniSerilestir(nextPlaylists),
      },
      { onConflict: 'user_id' }
    );
  };

  const loadRemoteAccount = async (user: User | null) => {
    if (!supabase || !user) {
      currentUserIdRef.current = null;
      setCurrentUsername(null);
      setCurrentUserEmail(null);
      setCurrentAvatarId(null);
      setFavoriteTrackIds(guestFavoriteTrackIdsRef.current);
      setPlaylists(guestPlaylistsRef.current);
      return;
    }

    currentUserIdRef.current = user.id;
    setCurrentUserEmail(user.email ?? null);

    const validTrackIds = new Set(machineRef.current.anlikDurumuGetir().queue.map((track) => track.id));
    const [{ data: profileRow }, { data: libraryRow }] = await Promise.all([
      supabase.from('profiles').select('username, email').eq('user_id', user.id).maybeSingle(),
      supabase.from('user_libraries').select('favorite_track_ids, playlists').eq('user_id', user.id).maybeSingle(),
    ]);

    const normalizedLibrary = uzakKutuphaneyiDuzenle((libraryRow as UzakKutuphaneSatiri | null) ?? null, validTrackIds);
    const profile = profileRow as ProfilSatiri | null;
    setCurrentUsername(profile?.username ?? user.user_metadata?.username ?? user.email?.split('@')[0] ?? 'Muziksever');
    setCurrentUserEmail(profile?.email ?? user.email ?? null);
    setCurrentAvatarId((user.user_metadata?.avatar_id as string | undefined) ?? null);
    setFavoriteTrackIds(normalizedLibrary.favoriteTrackIds);
    setPlaylists(normalizedLibrary.playlists);

    await saveRemoteLibrary(user.id, normalizedLibrary.favoriteTrackIds, normalizedLibrary.playlists).catch(() => undefined);
  };

  useEffect(() => {
    guestFavoriteTrackIdsRef.current = guestFavoriteTrackIds;
  }, [guestFavoriteTrackIds]);

  useEffect(() => {
    guestPlaylistsRef.current = guestPlaylists;
  }, [guestPlaylists]);

  useEffect(() => {
    favoriteTrackIdsRef.current = favoriteTrackIds;
  }, [favoriteTrackIds]);

  useEffect(() => {
    playlistsRef.current = playlists;
  }, [playlists]);

  useEffect(() => {
    const machine = machineRef.current;
    Audio.setAudioModeAsync({
      playsInSilentModeIOS: true,
      staysActiveInBackground: false,
      shouldDuckAndroid: true,
      playThroughEarpieceAndroid: false,
    }).catch(() => undefined);

    const unsubscribe = machine.dinleyiciEkle((nextSnapshot) => {
      setSnapshot(nextSnapshot);
    });

    return () => {
      unsubscribe();
      if (soundRef.current) {
        soundRef.current.unloadAsync().catch(() => undefined);
        soundRef.current = null;
      }
      machine.temizle();
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    const validTrackIds = new Set(machineRef.current.anlikDurumuGetir().queue.map((track) => track.id));

    const loadGuestLibrary = async () => {
      if (!KUTUPHANE_DEPOLAMA_DOSYASI) {
        hasLoadedLibraryRef.current = true;
        return;
      }

      try {
        const rawLibrary = await FileSystem.readAsStringAsync(KUTUPHANE_DEPOLAMA_DOSYASI);
        const parsedLibrary = misafirKutuphanesiniDuzenle(JSON.parse(rawLibrary), validTrackIds);
        if (!isMounted) return;
        setGuestFavoriteTrackIds(parsedLibrary.guestFavoriteTrackIds);
        setGuestPlaylists(parsedLibrary.guestPlaylists);
        setFavoriteTrackIds(parsedLibrary.guestFavoriteTrackIds);
        setPlaylists(parsedLibrary.guestPlaylists);
        setRecentTrackIds(parsedLibrary.recentTrackIds);
        setSearchTrackIds(parsedLibrary.searchTrackIds);
        setBlockedTrackIds(parsedLibrary.blockedTrackIds);
        applySkyTheme(parsedLibrary.activeThemeId);
        setActiveThemeIdState(parsedLibrary.activeThemeId);
        setNotificationPreferencesState(parsedLibrary.notificationPreferences);
      } catch {
        // First launch has no saved file yet.
      } finally {
        hasLoadedLibraryRef.current = true;
      }
    };

    loadGuestLibrary().catch(() => {
      hasLoadedLibraryRef.current = true;
    });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!hasLoadedLibraryRef.current || !KUTUPHANE_DEPOLAMA_DOSYASI) return;

    const library: KaliciMisafirKutuphanesi = {
      guestFavoriteTrackIds,
      guestPlaylists,
      recentTrackIds,
      searchTrackIds,
      blockedTrackIds,
      activeThemeId,
      notificationPreferences,
    };

    FileSystem.writeAsStringAsync(KUTUPHANE_DEPOLAMA_DOSYASI, JSON.stringify(library)).catch(() => undefined);
  }, [
    activeThemeId,
    blockedTrackIds,
    guestFavoriteTrackIds,
    guestPlaylists,
    notificationPreferences,
    recentTrackIds,
    searchTrackIds,
  ]);

  useEffect(() => {
    if (currentUserIdRef.current) return;
    setFavoriteTrackIds(guestFavoriteTrackIds);
    setPlaylists(guestPlaylists);
  }, []);

  useEffect(() => {
    applySkyTheme(activeThemeId);
  }, [activeThemeId]);

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;

    let isMounted = true;

    const syncAuth = async () => {
      const {
        data: { session },
      } = await client.auth.getSession();
      if (!isMounted) return;
      await loadRemoteAccount(session?.user ?? null).catch(() => undefined);
      if (isMounted) {
        setIsSupabaseReady(true);
      }
    };

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, session) => {
      loadRemoteAccount(session?.user ?? null)
        .catch(() => undefined)
        .finally(() => {
          if (isMounted) {
            setIsSupabaseReady(true);
          }
        });
    });

    syncAuth().catch(() => {
      if (isMounted) {
        setIsSupabaseReady(true);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [guestFavoriteTrackIds, guestPlaylists]);

  useEffect(() => {
    if (snapshot.mode !== 'playing' && snapshot.mode !== 'buffering') return;
    if (lastRecentTrackIdRef.current === snapshot.currentTrack.id) return;

    lastRecentTrackIdRef.current = snapshot.currentTrack.id;
    setRecentTrackIds((current) => [snapshot.currentTrack.id, ...current.filter((id) => id !== snapshot.currentTrack.id)]);
  }, [snapshot.currentTrack.id, snapshot.mode]);

  useEffect(() => {
    const loadId = ++loadGenerationRef.current;
    const machine = machineRef.current;

    const loadAndSync = async () => {
      const trackId = snapshot.currentTrack.id;
      const trackUrl = snapshot.currentTrack.audioUrl;

      const isStale = () => loadId !== loadGenerationRef.current;

      let loadedNewTrack = false;

      if (loadedTrackIdRef.current !== trackId) {
        loadedNewTrack = true;
        loadedTrackIdRef.current = null;
        if (soundRef.current) {
          try {
            soundRef.current.setOnPlaybackStatusUpdate(null);
          } catch {
            // ignore
          }
          await soundRef.current.unloadAsync().catch(() => undefined);
          soundRef.current = null;
        }

        if (isStale()) return;

        let sound: Audio.Sound | null = null;
        try {
          const resolvedUri = await resolveAudioUrl(trackUrl);
          if (isStale()) return;
          const created = await Audio.Sound.createAsync(
            { uri: resolvedUri },
            { shouldPlay: false, progressUpdateIntervalMillis: 250, volume }
          );
          sound = created.sound;
        } catch {
          if (isStale()) return;
          machine.next();
          return;
        }

        if (isStale()) {
          await sound.unloadAsync().catch(() => undefined);
          return;
        }

        sound.setOnPlaybackStatusUpdate((status) => {
          if (!status.isLoaded) return;
          if (loadedTrackIdRef.current !== trackId) return;

          machine.ilerlemeAyarla(Math.floor(status.positionMillis / 1000));

          if (status.didJustFinish) {
            const latest = machine.anlikDurumuGetir();
            if (latest.isRepeat) {
              machine.ilerlemeAyarla(0);
              soundRef.current?.replayAsync().catch(() => undefined);
              return;
            }

            machine.next();
          }
        });

        soundRef.current = sound;
        loadedTrackIdRef.current = trackId;
      }

      if (isStale()) return;
      if (!soundRef.current) return;

      const latest = machine.anlikDurumuGetir();
      const shouldPlay = latest.mode === 'playing' || latest.mode === 'buffering';
      const shouldPause = latest.mode === 'paused' || latest.mode === 'idle';

      if (shouldPlay) {
        const sound = soundRef.current;
        if (loadedNewTrack) {
          await sound
            .replayAsync()
            .catch(() => sound.playFromPositionAsync(0).catch(() => sound.playAsync().catch(() => undefined)));
        } else {
          await sound.playAsync().catch(() => undefined);
        }

        const status = await sound.getStatusAsync().catch(() => null);
        if (status && status.isLoaded && !status.isPlaying && !isStale()) {
          await sound.playAsync().catch(() => undefined);
        }
      } else if (shouldPause) {
        await soundRef.current.pauseAsync().catch(() => undefined);
      }
    };

    loadAndSync().catch(() => undefined);

    return () => {
      loadGenerationRef.current += 1;
    };
  }, [snapshot.mode, snapshot.currentTrack.id, snapshot.currentTrack.audioUrl, volume]);

  useEffect(() => {
    soundRef.current?.setVolumeAsync(volume).catch(() => undefined);
  }, [volume]);

  useEffect(() => {
    const mode = snapshot.mode;
    if (mode !== 'playing' && mode !== 'buffering') return;

    const tick = async () => {
      const sound = soundRef.current;
      const machine = machineRef.current;
      const snap = machine.anlikDurumuGetir();
      if (!sound || loadedTrackIdRef.current !== snap.currentTrack.id) return;

      const status = await sound.getStatusAsync().catch(() => null);
      if (!status || !status.isLoaded) return;
      if (loadedTrackIdRef.current !== snap.currentTrack.id) return;

      machine.ilerlemeAyarla(Math.floor(status.positionMillis / 1000));
    };

    const id = setInterval(() => {
      tick().catch(() => undefined);
    }, 400);

    return () => clearInterval(id);
  }, [snapshot.mode, snapshot.currentTrack.id]);

  const value = useMemo<PlayerContextValue>(() => {
    const machine = machineRef.current;

    return {
      snapshot,
      favoriteTrackIds,
      recentTrackIds,
      searchTrackIds,
      currentUsername,
      currentUserEmail,
      currentAvatarId,
      isLoggedIn: currentUserIdRef.current !== null,
      isSupabaseReady,
      activeThemeId,
      notificationPreferences,
      blockedTrackIds,
      playlists,
      play: () => machine.play(),
      pause: () => machine.pause(),
      togglePlayback: () => machine.oynatmayiDegistir(),
      toggleShuffle: () => machine.karistirmayiDegistir(),
      toggleRepeat: () => machine.tekrariDegistir(),
      toggleFavorite: (trackId: string) => {
        if (currentUserIdRef.current) {
          setFavoriteTrackIds((current) => {
            const nextFavorites = current.includes(trackId)
              ? current.filter((id) => id !== trackId)
              : [...current, trackId];
            saveRemoteLibrary(currentUserIdRef.current!, nextFavorites, playlistsRef.current).catch(() => undefined);
            return nextFavorites;
          });
          return;
        }

        setGuestFavoriteTrackIds((current) => {
          const nextFavorites = current.includes(trackId)
            ? current.filter((id) => id !== trackId)
            : [...current, trackId];
          setFavoriteTrackIds(nextFavorites);
          return nextFavorites;
        });
      },
      isFavorite: (trackId: string) => favoriteTrackIds.includes(trackId),
      isTrackBlocked: (trackId: string) => blockedTrackIds.includes(trackId),
      createPlaylist: (title: string, trackIds: string[]) => {
        const cleanTitle = title.trim();
        if (!cleanTitle || trackIds.length === 0) return;

        const nextPlaylist: CalmaListesi = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          title: cleanTitle,
          trackIds,
          createdAt: Date.now(),
        };

        if (currentUserIdRef.current) {
          const nextPlaylists = [...playlistsRef.current, nextPlaylist];
          setPlaylists(nextPlaylists);
          saveRemoteLibrary(currentUserIdRef.current, favoriteTrackIdsRef.current, nextPlaylists).catch(() => undefined);
          return;
        }

        applyGuestLibrary(guestFavoriteTrackIds, [...guestPlaylists, nextPlaylist]);
      },
      updatePlaylist: (playlistId: string, title: string, trackIds: string[]) => {
        const cleanTitle = title.trim();
        if (!cleanTitle) return;

        const mapper = (playlist: CalmaListesi) =>
          playlist.id === playlistId
            ? {
                ...playlist,
                title: cleanTitle,
                trackIds: [...new Set(trackIds)],
              }
            : playlist;

        if (currentUserIdRef.current) {
          const nextPlaylists = playlistsRef.current.map(mapper);
          setPlaylists(nextPlaylists);
          saveRemoteLibrary(currentUserIdRef.current, favoriteTrackIdsRef.current, nextPlaylists).catch(() => undefined);
          return;
        }

        applyGuestLibrary(guestFavoriteTrackIds, guestPlaylists.map(mapper));
      },
      deletePlaylist: (playlistId: string) => {
        const nextPlaylists = playlistsRef.current.filter((playlist) => playlist.id !== playlistId);

        if (currentUserIdRef.current) {
          setPlaylists(nextPlaylists);
          saveRemoteLibrary(currentUserIdRef.current, favoriteTrackIdsRef.current, nextPlaylists).catch(() => undefined);
          return;
        }

        applyGuestLibrary(guestFavoriteTrackIds, guestPlaylists.filter((playlist) => playlist.id !== playlistId));
      },
      volume,
      setVolume: (nextVolume: number) => {
        setVolumeState(Math.max(0, Math.min(nextVolume, 1)));
      },
      next: () => machine.next(),
      previous: () => machine.previous(),
      selectTrack: (index: number, playbackOrder?: number[]) => machine.sarkiSec(index, playbackOrder),
      seekTo: (seconds: number) => {
        const sound = soundRef.current;
        const snap = machine.anlikDurumuGetir();
        const max = snap.currentTrack.durationSec;
        const nextSec = Math.max(0, Math.min(seconds, max));
        machine.ilerlemeAyarla(Math.floor(nextSec));

        if (!sound) return;
        sound.setPositionAsync(Math.floor(nextSec * 1000)).catch(() => undefined);
      },
      addSearchTrack: (trackId: string) => {
        setSearchTrackIds((current) => [trackId, ...current.filter((id) => id !== trackId)].slice(0, 5));
      },
      removeSearchTrack: (trackId: string) => {
        setSearchTrackIds((current) => current.filter((id) => id !== trackId));
      },
      clearSearchHistory: () => {
        setSearchTrackIds([]);
      },
      updateNotificationPreferences: (next: Partial<BildirimTercihleri>) => {
        setNotificationPreferencesState((current) => ({
          ...current,
          ...next,
        }));
      },
      setAppTheme: (themeId: ThemeId) => {
        applySkyTheme(themeId);
        setActiveThemeIdState(themeId);
      },
      blockTrack: (trackId: string) => {
        setBlockedTrackIds((current) => (current.includes(trackId) ? current : [...current, trackId]));
        setRecentTrackIds((current) => current.filter((id) => id !== trackId));
        setSearchTrackIds((current) => current.filter((id) => id !== trackId));

        const nextFavorites = favoriteTrackIdsRef.current.filter((id) => id !== trackId);
        const nextPlaylists = sarkiyiCalmaListelerindenKaldir(playlistsRef.current, trackId);

        if (currentUserIdRef.current) {
          setFavoriteTrackIds(nextFavorites);
          setPlaylists(nextPlaylists);
          saveRemoteLibrary(currentUserIdRef.current, nextFavorites, nextPlaylists).catch(() => undefined);
        } else {
          setGuestFavoriteTrackIds(nextFavorites);
          setGuestPlaylists(nextPlaylists);
          setFavoriteTrackIds(nextFavorites);
          setPlaylists(nextPlaylists);
        }

        if (machine.anlikDurumuGetir().currentTrack.id === trackId) {
          machine.next();
        }
      },
      unblockTrack: (trackId: string) => {
        setBlockedTrackIds((current) => current.filter((id) => id !== trackId));
      },
      signIn: async (username: string, password: string) => {
        if (!supabase) {
          return {
            success: false,
            message: 'Supabase ayarlari eksik. .env dosyasina anahtar ekle.',
          };
        }

        const cleanUsername = username.trim();
        if (!cleanUsername) {
          return { success: false, message: 'Kullanıcı adı boş olamaz.' };
        }

        const { data: signInEmailRow, error: usernameLookupError } = await supabase
          .rpc('get_signin_email_by_username', { input_username: cleanUsername })
          .maybeSingle<KullaniciAdiSorguSatiri>();

        if (usernameLookupError) {
          return { success: false, message: 'Kullanıcı adı bulunamadı.' };
        }

        const signInEmail = signInEmailRow?.email;
        if (!signInEmail) {
          return { success: false, message: 'Kullanıcı adı bulunamadı.' };
        }

        const { error } = await supabase.auth.signInWithPassword({
          email: signInEmail,
          password: password.trim(),
        });

        if (error) {
          return { success: false, message: error.message };
        }

        return { success: true };
      },
      signUp: async (username: string, email: string, password: string) => {
        if (!supabase) {
          return {
            success: false,
            message: 'Supabase ayarlari eksik. .env dosyasina anahtar ekle.',
          };
        }

        const cleanUsername = username.trim();
        if (!cleanUsername) {
          return { success: false, message: 'Kullanıcı adı boş olamaz.' };
        }

        const { data: existingUsernameRow, error: existingUsernameError } = await supabase
          .rpc('get_signin_email_by_username', { input_username: cleanUsername })
          .maybeSingle<KullaniciAdiSorguSatiri>();

        if (existingUsernameError) {
          return { success: false, message: 'Kullanıcı adı kontrol edilemedi.' };
        }

        if (existingUsernameRow?.email) {
          return { success: false, message: 'Bu kullanıcı adı zaten kullanılıyor.' };
        }

        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password: password.trim(),
          options: {
            emailRedirectTo: KIMLIK_DOGRULAMA_YONLENDIRME_ADRESI,
            data: {
              username: cleanUsername,
            },
          },
        });

        if (error) {
          return { success: false, message: error.message };
        }

        const requiresEmailConfirmation = !data.session;
        return {
          success: true,
          requiresEmailConfirmation,
          message: requiresEmailConfirmation
            ? 'Üyeliğin oluşturuldu. Devam etmek için e-postanı doğrulaman gerekiyor.'
            : 'Hesabın oluşturuldu ve giriş yapıldı.',
        };
      },
      changePassword: async (currentPassword: string, nextPassword: string) => {
        if (!supabase || !currentUserIdRef.current || !currentUserEmail) {
          return { success: false, message: 'Şifre değiştirmek için giriş yap.' };
        }

        const cleanCurrentPassword = currentPassword.trim();
        const cleanNextPassword = nextPassword.trim();

        if (!cleanCurrentPassword || !cleanNextPassword) {
          return { success: false, message: 'Tüm şifre alanlarını doldur.' };
        }

        const { error: verifyError } = await supabase.auth.signInWithPassword({
          email: currentUserEmail,
          password: cleanCurrentPassword,
        });

        if (verifyError) {
          return { success: false, message: 'Eski şifre doğru değil.' };
        }

        const { error } = await supabase.auth.updateUser({
          password: cleanNextPassword,
        });

        if (error) {
          const normalizedMessage = error.message.toLocaleLowerCase('tr-TR');
          if (
            normalizedMessage.includes('different from the old password') ||
            normalizedMessage.includes('same password')
          ) {
            return { success: false, message: 'Yeni şifre eski şifreden farklı olmalı.' };
          }
          return { success: false, message: error.message };
        }

        return { success: true, message: 'Şifre güncellendi.' };
      },
      updateAvatar: async (avatarId: string | null) => {
        if (!supabase || !currentUserIdRef.current) {
          return { success: false, message: 'Avatar secmek icin giris yap.' };
        }

        const cleanAvatarId = avatarId?.trim() || null;

        const { error } = await supabase.auth.updateUser({
          data: {
            avatar_id: cleanAvatarId,
          },
        });

        if (error) {
          return { success: false, message: 'Avatar kaydedilemedi.' };
        }

        void (async () => {
          try {
            await supabase.from('profiles').update({ avatar_url: cleanAvatarId } as never).eq('user_id', currentUserIdRef.current);
          } catch {
            // avatar_url kolonu henuz eklenmemis olsa bile metadata kaydi yeterli.
          }
        })();

        setCurrentAvatarId(cleanAvatarId);
        return { success: true, message: 'Avatar guncellendi.' };
      },
      logout: async () => {
        if (!supabase) {
          currentUserIdRef.current = null;
          setCurrentUsername(null);
          setCurrentUserEmail(null);
          setCurrentAvatarId(null);
          setFavoriteTrackIds(guestFavoriteTrackIdsRef.current);
          setPlaylists(guestPlaylistsRef.current);
          return;
        }

        await supabase.auth.signOut();
      },
    };
  }, [
    activeThemeId,
    blockedTrackIds,
    currentUserEmail,
    currentUsername,
    currentAvatarId,
    favoriteTrackIds,
    guestFavoriteTrackIds,
    guestPlaylists,
    isSupabaseReady,
    notificationPreferences,
    playlists,
    recentTrackIds,
    searchTrackIds,
    snapshot,
    volume,
  ]);

  return <MuzikOynaticiBaglami.Provider value={value}>{children}</MuzikOynaticiBaglami.Provider>;
}

export const MusicPlayerProvider = MuzikOynaticiSaglayicisi;

export function muzikOynaticisiniKullan() {
  const context = useContext(MuzikOynaticiBaglami);
  if (!context) {
    throw new Error('muzikOynaticisiniKullan, MuzikOynaticiSaglayicisi içinde kullanılmalı.');
  }
  return context;
}

export const useMusicPlayer = muzikOynaticisiniKullan;
