export type Track = {
  id: string;
  title: string;
  artist: string;
  cover: string;
  audioUrl: string;
  durationSec: number;
};

export type Playlist = {
  id: string;
  title: string;
  trackIds: string[];
  createdAt: number;
};

export type PlayerMode = 'idle' | 'buffering' | 'playing' | 'paused';

export type PlayerSnapshot = {
  mode: PlayerMode;
  statusText: string;
  trackIndex: number;
  progressSec: number;
  isShuffle: boolean;
  isRepeat: boolean;
  currentTrack: Track;
  queue: Track[];
  playbackOrder: number[];
};
