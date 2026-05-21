import { IconSymbol } from '@/components/ui/icon-symbol';
import { Sky } from '@/constants/theme';
import { useMusicPlayer } from '@/providers/music-player-provider';
import { formatDuration } from '@/utils/time';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function FixedMiniPlayer() {
  const router = useRouter();
  const { snapshot, previous, togglePlayback, next, activeThemeId } = useMusicPlayer();
  const insets = useSafeAreaInsets();
  const progressRatio = Math.min(snapshot.progressSec / snapshot.currentTrack.durationSec, 1);
  const styles = useMemo(() => createStyles(activeThemeId), [activeThemeId]);

  return (
    <View style={[styles.wrapper, { bottom: 58 + insets.bottom }]}>
      <View style={styles.card}>
        <View style={styles.row}>
          <Pressable onPress={() => router.push('/now-playing')} style={styles.trackPressable}>
            <Image source={{ uri: snapshot.currentTrack.cover }} style={styles.cover} />
            <View style={styles.trackInfo}>
              <Text numberOfLines={1} style={styles.title}>
                {snapshot.currentTrack.title}
              </Text>
              <Text numberOfLines={1} style={styles.artist}>
                {snapshot.currentTrack.artist} - {formatDuration(snapshot.progressSec)}
              </Text>
            </View>
          </Pressable>

          <Pressable onPress={previous} style={styles.iconButton}>
            <IconSymbol size={22} name="backward.fill" color={Sky.surface} />
          </Pressable>
          <Pressable onPress={togglePlayback} style={styles.iconButton}>
            <IconSymbol size={24} name={snapshot.mode === 'playing' ? 'pause.fill' : 'play.fill'} color={Sky.surface} />
          </Pressable>
          <Pressable onPress={next} style={styles.iconButton}>
            <IconSymbol size={22} name="forward.fill" color={Sky.surface} />
          </Pressable>
        </View>
        <Pressable onPress={() => router.push('/now-playing')} style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progressRatio * 100}%` }]} />
        </Pressable>
      </View>
    </View>
  );
}

const createStyles = (themeKey: string) => {
  void themeKey;
  return StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 10,
    right: 10,
    zIndex: 50,
  },
  card: {
    backgroundColor: Sky.text,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  trackPressable: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cover: {
    width: 40,
    height: 40,
    borderRadius: 6,
  },
  trackInfo: {
    flex: 1,
  },
  title: {
    color: Sky.surface,
    fontSize: 14,
    fontWeight: '700',
  },
  artist: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12,
    marginTop: 1,
  },
  iconButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: {
    marginTop: 7,
    height: 3,
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  progressFill: {
    height: 3,
    borderRadius: 99,
    backgroundColor: Sky.surface,
  },
  });
};
