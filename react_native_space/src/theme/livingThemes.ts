export type LivingThemeId = 'sakura' | 'moonlight' | 'lavender' | 'sunlit' | 'ocean';

export type ParticleKind = 'petals' | 'stars' | 'fireflies' | 'sunmotes' | 'bubbles';

export interface LivingThemeSurface {
  background: string;
  card: string;
  cardElevated: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  inputBg: string;
  tabBg: string;
  backdropGradient: readonly [string, string, string];
  orbA: string;
  orbB: string;
}

export interface LivingThemeDefinition {
  id: LivingThemeId;
  name: string;
  tagline: string;
  badge: string;
  particleKind: ParticleKind;
  particleColors: readonly string[];
  isDarkNative: boolean;
  primary: string;
  primaryDark: string;
  primaryLight: string;
  accent: string;
  accentLight: string;
  floTeal: string;
  floTealLight: string;
  gradient: readonly [string, string];
  previewGradient: readonly [string, string, string];
  light: LivingThemeSurface;
  dark: LivingThemeSurface;
}

export const LIVING_THEMES: Record<LivingThemeId, LivingThemeDefinition> = {
  sakura: {
    id: 'sakura',
    name: 'Sakura Baharı',
    tagline: 'Uçuşan kiraz çiçekleri ve sıcak pembe krem',
    badge: '🌸',
    particleKind: 'petals',
    particleColors: ['#F4A5B8', '#E57A96', '#F8C6D2', '#D9637E'],
    isDarkNative: false,
    primary: '#C84B68',
    primaryDark: '#9A314A',
    primaryLight: '#E3849B',
    accent: '#C84B68',
    accentLight: '#FAE8ED',
    floTeal: '#468B7A',
    floTealLight: '#E5F2EE',
    gradient: ['#D45A76', '#B73F5B'],
    previewGradient: ['#FFF5F7', '#FBE0E7', '#F4B8C8'],
    light: {
      background: '#FDF7F7',
      card: '#FFFFFF',
      cardElevated: '#FFF9FA',
      text: '#24181C',
      textSecondary: '#665359',
      textMuted: '#99878D',
      border: '#F0E1E5',
      inputBg: '#F8EFF1',
      tabBg: '#FFFFFF',
      backdropGradient: ['#FFF4F6', '#FDF8F5', '#FAF2F4'],
      orbA: 'rgba(232, 145, 168, 0.22)',
      orbB: 'rgba(244, 198, 178, 0.20)',
    },
    dark: {
      background: '#171115',
      card: '#22191E',
      cardElevated: '#2A2026',
      text: '#F8F0F2',
      textSecondary: '#BFAEB3',
      textMuted: '#8B797F',
      border: '#35282F',
      inputBg: '#2B2026',
      tabBg: '#1D151A',
      backdropGradient: ['#1E1419', '#171115', '#1B1319'],
      orbA: 'rgba(227, 132, 155, 0.16)',
      orbB: 'rgba(198, 92, 120, 0.12)',
    },
  },
  moonlight: {
    id: 'moonlight',
    name: 'Gece Ayı',
    tagline: 'Parıldayan yıldızlar ve huzurlu gece gökyüzü',
    badge: '🌙',
    particleKind: 'stars',
    particleColors: ['#F6D48B', '#E9A5C0', '#C6B7F5', '#FFFFFF'],
    isDarkNative: true,
    primary: '#E07FA0',
    primaryDark: '#B15375',
    primaryLight: '#F2AFC6',
    accent: '#E07FA0',
    accentLight: '#2E223B',
    floTeal: '#62B8A6',
    floTealLight: '#1E3335',
    gradient: ['#E286A6', '#9D6AC8'],
    previewGradient: ['#16132B', '#281F4A', '#432B5E'],
    light: {
      background: '#141126',
      card: '#1E1A35',
      cardElevated: '#262144',
      text: '#F6F2FC',
      textSecondary: '#BEB6D4',
      textMuted: '#877EA3',
      border: '#322B52',
      inputBg: '#272242',
      tabBg: '#19152E',
      backdropGradient: ['#1B1636', '#141126', '#1F1738'],
      orbA: 'rgba(224, 127, 160, 0.20)',
      orbB: 'rgba(138, 114, 214, 0.22)',
    },
    dark: {
      background: '#110E20',
      card: '#1B1730',
      cardElevated: '#231E3E',
      text: '#F6F2FC',
      textSecondary: '#BEB6D4',
      textMuted: '#877EA3',
      border: '#2E274B',
      inputBg: '#241F3D',
      tabBg: '#161229',
      backdropGradient: ['#181330', '#110E20', '#1C1433'],
      orbA: 'rgba(224, 127, 160, 0.18)',
      orbB: 'rgba(138, 114, 214, 0.20)',
    },
  },
  lavender: {
    id: 'lavender',
    name: 'Lavanta Rüzgarı',
    tagline: 'Işıldayan ateş böcekleri ve yumuşak lila esinti',
    badge: '🪻',
    particleKind: 'fireflies',
    particleColors: ['#A98CE0', '#7FC4B1', '#D3B8F5', '#F3D295'],
    isDarkNative: false,
    primary: '#7D5BA6',
    primaryDark: '#5B3D80',
    primaryLight: '#AC8ED1',
    accent: '#7D5BA6',
    accentLight: '#EFE8FA',
    floTeal: '#469682',
    floTealLight: '#E3F3EE',
    gradient: ['#8D6AB8', '#684892'],
    previewGradient: ['#F7F3FD', '#E7DBF8', '#D5C3F0'],
    light: {
      background: '#F7F4FC',
      card: '#FFFFFF',
      cardElevated: '#FBF9FE',
      text: '#211A2B',
      textSecondary: '#615673',
      textMuted: '#9287A3',
      border: '#E7DFF3',
      inputBg: '#F1ECF9',
      tabBg: '#FFFFFF',
      backdropGradient: ['#F6F0FD', '#F8F5FC', '#F0F5F4'],
      orbA: 'rgba(169, 140, 224, 0.22)',
      orbB: 'rgba(127, 196, 177, 0.18)',
    },
    dark: {
      background: '#16131F',
      card: '#211C2E',
      cardElevated: '#292338',
      text: '#F5F2FA',
      textSecondary: '#B9B0CA',
      textMuted: '#847B96',
      border: '#342D46',
      inputBg: '#2A243A',
      tabBg: '#1B1726',
      backdropGradient: ['#1D172B', '#16131F', '#181A26'],
      orbA: 'rgba(169, 140, 224, 0.18)',
      orbB: 'rgba(127, 196, 177, 0.12)',
    },
  },
  sunlit: {
    id: 'sunlit',
    name: 'Güneşli Bahçe',
    tagline: 'Yükselen altın ışık zerreleri ve sıcak toprak tonu',
    badge: '☀️',
    particleKind: 'sunmotes',
    particleColors: ['#F2B86B', '#E58A6E', '#F7D48C', '#D9745B'],
    isDarkNative: false,
    primary: '#CF5D48',
    primaryDark: '#A03E2C',
    primaryLight: '#E8907E',
    accent: '#CF5D48',
    accentLight: '#FBECE7',
    floTeal: '#4C8B72',
    floTealLight: '#E6F1EC',
    gradient: ['#DA6C54', '#BA4B38'],
    previewGradient: ['#FFF8EF', '#FCE5CC', '#F5C49E'],
    light: {
      background: '#FCF7F0',
      card: '#FFFFFF',
      cardElevated: '#FFFDF9',
      text: '#291E19',
      textSecondary: '#6E5A50',
      textMuted: '#9E8C82',
      border: '#F0E4D8',
      inputBg: '#F6EFE6',
      tabBg: '#FFFFFF',
      backdropGradient: ['#FFF6EA', '#FCF7F0', '#FAF0E6'],
      orbA: 'rgba(242, 184, 107, 0.25)',
      orbB: 'rgba(229, 138, 110, 0.18)',
    },
    dark: {
      background: '#191411',
      card: '#241D19',
      cardElevated: '#2D241F',
      text: '#FAF3EC',
      textSecondary: '#C2B1A5',
      textMuted: '#8D7C70',
      border: '#382E28',
      inputBg: '#2D2520',
      tabBg: '#1E1815',
      backdropGradient: ['#221A15', '#191411', '#1E1714'],
      orbA: 'rgba(242, 184, 107, 0.16)',
      orbB: 'rgba(229, 138, 110, 0.14)',
    },
  },
  ocean: {
    id: 'ocean',
    name: 'Okyanus Huzuru',
    tagline: 'Yükselen sedef kabarcıklar ve ferah deniz esintisi',
    badge: '🌊',
    particleKind: 'bubbles',
    particleColors: ['#7ECDC6', '#9AD8E6', '#F0A4B4', '#BBE8E2'],
    isDarkNative: false,
    primary: '#2E807A',
    primaryDark: '#1E5D58',
    primaryLight: '#68B5AF',
    accent: '#2E807A',
    accentLight: '#E2F3F1',
    floTeal: '#2E807A',
    floTealLight: '#E2F3F1',
    gradient: ['#3A958E', '#236D67'],
    previewGradient: ['#EFFAF9', '#D1EFEA', '#A5DDD6'],
    light: {
      background: '#F2F9F8',
      card: '#FFFFFF',
      cardElevated: '#F9FDFC',
      text: '#162626',
      textSecondary: '#516968',
      textMuted: '#829A99',
      border: '#DCECEB',
      inputBg: '#E9F4F3',
      tabBg: '#FFFFFF',
      backdropGradient: ['#ECF8F7', '#F3FAFA', '#EDF4F8'],
      orbA: 'rgba(126, 205, 198, 0.24)',
      orbB: 'rgba(154, 216, 230, 0.22)',
    },
    dark: {
      background: '#101A1B',
      card: '#182627',
      cardElevated: '#203032',
      text: '#ECF7F7',
      textSecondary: '#A8C2C2',
      textMuted: '#738E8E',
      border: '#273A3C',
      inputBg: '#1F2F31',
      tabBg: '#142021',
      backdropGradient: ['#132325', '#101A1B', '#121E24'],
      orbA: 'rgba(104, 181, 175, 0.17)',
      orbB: 'rgba(126, 175, 214, 0.14)',
    },
  },
};

export const LIVING_THEME_LIST: LivingThemeDefinition[] = [
  LIVING_THEMES.sakura,
  LIVING_THEMES.moonlight,
  LIVING_THEMES.lavender,
  LIVING_THEMES.sunlit,
  LIVING_THEMES.ocean,
];
