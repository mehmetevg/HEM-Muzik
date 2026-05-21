export type AvatarOption = {
  id: string;
  title: string;
  imageSource: number | null;
};

export const AVATAR_OPTIONS: AvatarOption[] = [
  {
    id: 'none',
    title: 'Yok',
    imageSource: null,
  },
  {
    id: 'melody',
    title: 'Melody',
    imageSource: require('../assets/images/avatars/melody.png'),
  },
  {
    id: 'rhythm',
    title: 'Rhythm',
    imageSource: require('../assets/images/avatars/rhythm.png'),
  },
  {
    id: 'vinyl',
    title: 'Vinyl',
    imageSource: require('../assets/images/avatars/vinyl.png'),
  },
  {
    id: 'echo',
    title: 'Echo',
    imageSource: require('../assets/images/avatars/echo.png'),
  },
  {
    id: 'chorus',
    title: 'Chorus',
    imageSource: require('../assets/images/avatars/chorus.png'),
  },
  {
    id: 'tempo',
    title: 'Tempo',
    imageSource: require('../assets/images/avatars/tempo.png'),
  },
  {
    id: 'lyric',
    title: 'Lyric',
    imageSource: require('../assets/images/avatars/lyric.png'),
  },
  {
    id: 'pulse',
    title: 'Pulse',
    imageSource: require('../assets/images/avatars/pulse.png'),
  },
  {
    id: 'groove',
    title: 'Groove',
    imageSource: require('../assets/images/avatars/groove.png'),
  },
  {
    id: 'harmony',
    title: 'Harmony',
    imageSource: require('../assets/images/avatars/harmony.png'),
  },
  {
    id: 'bass',
    title: 'Bass',
    imageSource: require('../assets/images/avatars/bass.png'),
  },
  {
    id: 'treble',
    title: 'Treble',
    imageSource: require('../assets/images/avatars/treble.png'),
  },
  {
    id: 'solo',
    title: 'Solo',
    imageSource: require('../assets/images/avatars/solo.png'),
  },
  {
    id: 'stage',
    title: 'Stage',
    imageSource: require('../assets/images/avatars/stage.png'),
  },
];
