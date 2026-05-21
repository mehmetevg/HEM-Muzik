import { Platform } from 'react-native';

type GokyuzuPaleti = {
  page: string;
  pageDeep: string;
  surface: string;
  surfaceMuted: string;
  surfaceCard: string;
  border: string;
  borderSoft: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  accent: string;
  accentBright: string;
  accentSoft: string;
  progressTrack: string;
  progressFill: string;
  tabBar: string;
  tabInactive: string;
  chip: string;
  chipText: string;
  shadow: string;
};

export type ThemeId =
  | 'default'
  | 'ocean'
  | 'forest'
  | 'rose'
  | 'dusk'
  | 'berry'
  | 'sand'
  | 'neon'
  | 'graphite';

const TEMA_KUTUPHANESI: Record<
  ThemeId,
  {
    label: string;
    description: string;
    preview: [string, string, string];
    palette: GokyuzuPaleti;
  }
> = {
  default: {
    label: 'Varsayılan',
    description: 'Canlı kırmızı vurgulu ana tema.',
    preview: ['#FFF4F4', '#D62839', '#5C1020'],
    palette: {
      page: '#FFF4F4',
      pageDeep: '#FFC9CF',
      surface: '#FFFFFF',
      surfaceMuted: '#FFE8EB',
      surfaceCard: '#FFFAFB',
      border: '#F2A7B0',
      borderSoft: '#FFD2D8',
      text: '#5C1020',
      textMuted: '#8B4151',
      textSubtle: '#AE6A78',
      accent: '#D62839',
      accentBright: '#EF4456',
      accentSoft: '#FF9AA6',
      progressTrack: '#F3B7BF',
      progressFill: '#C1122B',
      tabBar: '#FFF0F2',
      tabInactive: '#A35A68',
      chip: '#FFE2E6',
      chipText: '#B3142A',
      shadow: 'rgba(92, 16, 32, 0.18)',
    },
  },
  ocean: {
    label: 'Okyanus',
    description: 'Ferah mavi ve mercan dengesi.',
    preview: ['#D8F1FF', '#2A9DF4', '#16425B'],
    palette: {
      page: '#D8F1FF',
      pageDeep: '#93D9FF',
      surface: '#FFFFFF',
      surfaceMuted: '#EDF9FF',
      surfaceCard: '#F9FDFF',
      border: '#68C4F7',
      borderSoft: '#B5E7FF',
      text: '#16425B',
      textMuted: '#3D6D88',
      textSubtle: '#5F8FA9',
      accent: '#2A9DF4',
      accentBright: '#56B5FF',
      accentSoft: '#8BD0FF',
      progressTrack: '#A4DFFF',
      progressFill: '#117DD6',
      tabBar: '#EEF9FF',
      tabInactive: '#5E88A5',
      chip: '#DFF3FF',
      chipText: '#126DAF',
      shadow: 'rgba(22, 66, 91, 0.16)',
    },
  },
  forest: {
    label: 'Orman',
    description: 'Doğal yeşiller ve koyu çam tonları.',
    preview: ['#E7F5EA', '#2B6B4A', '#163728'],
    palette: {
      page: '#E7F5EA',
      pageDeep: '#B7D9C2',
      surface: '#FFFFFF',
      surfaceMuted: '#F1F9F3',
      surfaceCard: '#FAFFFB',
      border: '#6CB38C',
      borderSoft: '#C7E4D0',
      text: '#163728',
      textMuted: '#446757',
      textSubtle: '#628472',
      accent: '#2B6B4A',
      accentBright: '#3F8761',
      accentSoft: '#97C8AA',
      progressTrack: '#BEDFC9',
      progressFill: '#205237',
      tabBar: '#EEF7F0',
      tabInactive: '#5D796A',
      chip: '#E0F0E5',
      chipText: '#215238',
      shadow: 'rgba(22, 55, 40, 0.16)',
    },
  },
  rose: {
    label: 'Gül',
    description: 'Pembe ve nar tonları.',
    preview: ['#FFE4EC', '#E85D75', '#61253B'],
    palette: {
      page: '#FFE4EC',
      pageDeep: '#FFB8C7',
      surface: '#FFFFFF',
      surfaceMuted: '#FFF0F4',
      surfaceCard: '#FFF9FB',
      border: '#F29AAF',
      borderSoft: '#FFD0DC',
      text: '#61253B',
      textMuted: '#8B4A61',
      textSubtle: '#AC6D83',
      accent: '#E85D75',
      accentBright: '#F47A8E',
      accentSoft: '#FFB2C1',
      progressTrack: '#F6B4C3',
      progressFill: '#D8455F',
      tabBar: '#FFF2F6',
      tabInactive: '#A56579',
      chip: '#FFE3EB',
      chipText: '#B83A58',
      shadow: 'rgba(97, 37, 59, 0.16)',
    },
  },
  dusk: {
    label: 'Akşamüstü',
    description: 'Kayısı tonları ve serin ufuk mavisi.',
    preview: ['#FFF0DB', '#F08A24', '#465C96'],
    palette: {
      page: '#FFF0DB',
      pageDeep: '#F5C896',
      surface: '#FFFFFF',
      surfaceMuted: '#FFF6EC',
      surfaceCard: '#FFFDF9',
      border: '#E2AB6A',
      borderSoft: '#F3D8B4',
      text: '#465C96',
      textMuted: '#6A78A1',
      textSubtle: '#8A96B8',
      accent: '#F08A24',
      accentBright: '#FFA54F',
      accentSoft: '#F8C99D',
      progressTrack: '#F1C79F',
      progressFill: '#D86F10',
      tabBar: '#FFF5E8',
      tabInactive: '#83776A',
      chip: '#FBE7CF',
      chipText: '#BA5D09',
      shadow: 'rgba(70, 92, 150, 0.15)',
    },
  },
  berry: {
    label: 'Meyve',
    description: 'Canlı fuşya ve yumuşak krem.',
    preview: ['#FFE6F4', '#D63384', '#4C1D36'],
    palette: {
      page: '#FFE6F4',
      pageDeep: '#FFC2E2',
      surface: '#FFFFFF',
      surfaceMuted: '#FFF2FA',
      surfaceCard: '#FFF9FD',
      border: '#F28BC5',
      borderSoft: '#FFD1EC',
      text: '#4C1D36',
      textMuted: '#7B4B65',
      textSubtle: '#9B6A85',
      accent: '#D63384',
      accentBright: '#E7549C',
      accentSoft: '#F5AAD1',
      progressTrack: '#F8B9DB',
      progressFill: '#B91F6E',
      tabBar: '#FFF2FA',
      tabInactive: '#946981',
      chip: '#FFE1F1',
      chipText: '#AF1F66',
      shadow: 'rgba(76, 29, 54, 0.16)',
    },
  },
  sand: {
    label: 'Kum',
    description: 'Açık bej ve bronz karışımı.',
    preview: ['#F6EBD9', '#B97A3D', '#5D4831'],
    palette: {
      page: '#F6EBD9',
      pageDeep: '#E7C79E',
      surface: '#FFFFFF',
      surfaceMuted: '#FBF5EC',
      surfaceCard: '#FFFDFA',
      border: '#D3A66C',
      borderSoft: '#E9D3B7',
      text: '#5D4831',
      textMuted: '#83684A',
      textSubtle: '#A28769',
      accent: '#B97A3D',
      accentBright: '#D09254',
      accentSoft: '#E8C79F',
      progressTrack: '#E4CCAD',
      progressFill: '#9D6230',
      tabBar: '#FCF6EE',
      tabInactive: '#8C7A67',
      chip: '#F2E4D2',
      chipText: '#8C592A',
      shadow: 'rgba(93, 72, 49, 0.15)',
    },
  },
  neon: {
    label: 'Neon',
    description: 'Elektrik mavisi ve parlak pembe enerjisi.',
    preview: ['#E6FAFF', '#00B8FF', '#10233F'],
    palette: {
      page: '#E6FAFF',
      pageDeep: '#B8ECFF',
      surface: '#FFFFFF',
      surfaceMuted: '#F2FCFF',
      surfaceCard: '#FAFEFF',
      border: '#7BDEFF',
      borderSoft: '#C9F3FF',
      text: '#10233F',
      textMuted: '#415B7A',
      textSubtle: '#6F89A4',
      accent: '#00B8FF',
      accentBright: '#FF4FD8',
      accentSoft: '#9BE9FF',
      progressTrack: '#BFEAFF',
      progressFill: '#008FCC',
      tabBar: '#F1FAFF',
      tabInactive: '#68839C',
      chip: '#E2F5FF',
      chipText: '#007EB5',
      shadow: 'rgba(16, 35, 63, 0.16)',
    },
  },
  graphite: {
    label: 'Grafiti',
    description: 'Beton gri zemin ve canlı boya vurgusu.',
    preview: ['#F0F0F2', '#FF7A18', '#1F232B'],
    palette: {
      page: '#F0F0F2',
      pageDeep: '#D8D8DE',
      surface: '#FFFFFF',
      surfaceMuted: '#F5F5F7',
      surfaceCard: '#FCFCFD',
      border: '#C0C2C9',
      borderSoft: '#E0E2E8',
      text: '#1F232B',
      textMuted: '#525863',
      textSubtle: '#7A818D',
      accent: '#FF7A18',
      accentBright: '#FF9750',
      accentSoft: '#FFD2B0',
      progressTrack: '#D9DCE3',
      progressFill: '#D95E00',
      tabBar: '#F5F5F8',
      tabInactive: '#737A86',
      chip: '#EBECF0',
      chipText: '#C05200',
      shadow: 'rgba(31, 35, 43, 0.16)',
    },
  },
};

export const SKY_THEME_OPTIONS = (Object.entries(TEMA_KUTUPHANESI) as Array<
  [ThemeId, (typeof TEMA_KUTUPHANESI)[ThemeId]]
>).map(([id, config]) => ({
  id,
  label: config.label,
  description: config.description,
  preview: config.preview,
})) as Array<{
  id: ThemeId;
  label: string;
  description: string;
  preview: [string, string, string];
}>;

const VARSAYILAN_TEMA_KIMLIGI: ThemeId = 'default';

const temayiKopyala = (themeId: ThemeId): GokyuzuPaleti => ({
  ...TEMA_KUTUPHANESI[themeId].palette,
});

export const Sky = temayiKopyala(VARSAYILAN_TEMA_KIMLIGI);

export const Colors = {
  light: {
    text: Sky.text,
    background: Sky.page,
    tint: Sky.accent,
    icon: Sky.textMuted,
    tabIconDefault: Sky.tabInactive,
    tabIconSelected: Sky.accent,
  },
  dark: {
    text: '#FFF1F3',
    background: '#2E0B14',
    tint: Sky.accentSoft,
    icon: '#FFC6CF',
    tabIconDefault: '#A35A68',
    tabIconSelected: Sky.accentSoft,
  },
};

export function applySkyTheme(themeId: ThemeId) {
  const palette = temayiKopyala(themeId);
  Object.assign(Sky, palette);
  Object.assign(Colors.light, {
    text: palette.text,
    background: palette.page,
    tint: palette.accent,
    icon: palette.textMuted,
    tabIconDefault: palette.tabInactive,
    tabIconSelected: palette.accent,
  });
  Object.assign(Colors.dark, {
    tint: palette.accentSoft,
    tabIconSelected: palette.accentSoft,
  });
}

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
