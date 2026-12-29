import type { ImageSourcePropType } from 'react-native';
import type { Ionicons } from '@expo/vector-icons';
import { AppImages } from '@/src/theme/images';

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
  veilTop: string;
  veilMid: string;
  veilBottom: string;
  orbA: string;
  orbB: string;
}

export interface LivingThemeDefinition {
  id: LivingThemeId;
  name: string;
  tagline: string;
  badge: string;
  iconName: keyof typeof Ionicons.glyphMap;
  backgroundImage: ImageSourcePropType;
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
    name: 'Sakura baharı',
    tagline: 'Süzülen kiraz yaprakları ve suluboya krem kağıt',
    badge: 'S',
    iconName: 'flower-outline',
    backgroundImage: AppImages.bgThemeSakura,
    particleKind: 'petals',
    particleColors: ['#E797A8', '#D77289', '#F2BAC6', '#C95A74'],
    isDarkNative: false,
    primary: '#BC4D66',
    primaryDark: '#8F3349',
    primaryLight: '#DC8599',
    accent: '#BC4D66',
    accentLight: '#F8E8EC',
    floTeal: '#467E70',
    floTealLight: '#E5F0EC',
    gradient: ['#C85B74', '#A83F58'],
    previewGradient: ['#FCF4F2', '#F5D9DE', '#E7B1BD'],
    light: {
      background: '#FBF5F2',
      card: 'rgba(255, 252, 250, 0.92)',
      cardElevated: 'rgba(255, 253, 252, 0.96)',
      text: '#281B1E',
      textSecondary: '#655157',
      textMuted: '#948187',
      border: '#EADCD9',
      inputBg: '#F4EAE8',
      tabBg: 'rgba(255, 252, 250, 0.95)',
      backdropGradient: ['rgba(251,245,242,0.16)', 'rgba(251,245,242,0.52)', 'rgba(251,245,242,0.28)'],
      veilTop: 'rgba(251, 245, 242, 0.22)',
      veilMid: 'rgba(251, 245, 242, 0.56)',
      veilBottom: 'rgba(251, 245, 242, 0.30)',
      orbA: 'rgba(220, 133, 153, 0.14)',
      orbB: 'rgba(232, 188, 174, 0.12)',
    },
    dark: {
      background: '#171114',
      card: 'rgba(34, 25, 30, 0.90)',
      cardElevated: 'rgba(42, 31, 37, 0.94)',
      text: '#F7EFEF',
      textSecondary: '#C2B1B5',
      textMuted: '#8D7A80',
      border: '#392A31',
      inputBg: '#2B2026',
      tabBg: 'rgba(28, 20, 24, 0.95)',
      backdropGradient: ['rgba(23,17,20,0.68)', 'rgba(23,17,20,0.82)', 'rgba(23,17,20,0.74)'],
      veilTop: 'rgba(23, 17, 20, 0.70)',
      veilMid: 'rgba(23, 17, 20, 0.84)',
      veilBottom: 'rgba(23, 17, 20, 0.76)',
      orbA: 'rgba(220, 133, 153, 0.12)',
      orbB: 'rgba(188, 77, 102, 0.10)',
    },
  },
  moonlight: {
    id: 'moonlight',
    name: 'Gece ayı',
    tagline: 'Yıldızlı gece gökyüzü, bulutlar ve sakin hilal',
    badge: 'G',
    iconName: 'moon-outline',
    backgroundImage: AppImages.bgThemeMoonlight,
    particleKind: 'stars',
    particleColors: ['#F4D89A', '#E6B2BE', '#D8DCEB', '#FFFFFF'],
    isDarkNative: true,
    primary: '#DA869C',
    primaryDark: '#AA586E',
    primaryLight: '#ECB2C2',
    accent: '#D8B46E',
    accentLight: '#2A253A',
    floTeal: '#67AFA0',
    floTealLight: '#1E3234',
    gradient: ['#DA869C', '#9E687B'],
    previewGradient: ['#191F36', '#2A304E', '#4F445C'],
    light: {
      background: '#161A2C',
      card: 'rgba(30, 34, 54, 0.86)',
      cardElevated: 'rgba(38, 42, 66, 0.92)',
      text: '#F5F2EE',
      textSecondary: '#C2BFC8',
      textMuted: '#8D8A99',
      border: 'rgba(218, 210, 224, 0.16)',
      inputBg: 'rgba(42, 46, 70, 0.88)',
      tabBg: 'rgba(24, 27, 44, 0.94)',
      backdropGradient: ['rgba(18,22,38,0.28)', 'rgba(20,24,42,0.50)', 'rgba(18,22,38,0.34)'],
      veilTop: 'rgba(18, 22, 38, 0.30)',
      veilMid: 'rgba(20, 24, 42, 0.56)',
      veilBottom: 'rgba(18, 22, 38, 0.40)',
      orbA: 'rgba(218, 134, 156, 0.12)',
      orbB: 'rgba(216, 180, 110, 0.10)',
    },
    dark: {
      background: '#111424',
      card: 'rgba(25, 28, 46, 0.88)',
      cardElevated: 'rgba(33, 37, 58, 0.94)',
      text: '#F5F2EE',
      textSecondary: '#C2BFC8',
      textMuted: '#8D8A99',
      border: 'rgba(218, 210, 224, 0.14)',
      inputBg: 'rgba(36, 40, 62, 0.90)',
      tabBg: 'rgba(20, 22, 38, 0.95)',
      backdropGradient: ['rgba(14,17,30,0.40)', 'rgba(14,17,30,0.62)', 'rgba(14,17,30,0.48)'],
      veilTop: 'rgba(14, 17, 30, 0.42)',
      veilMid: 'rgba(14, 17, 30, 0.66)',
      veilBottom: 'rgba(14, 17, 30, 0.52)',
      orbA: 'rgba(218, 134, 156, 0.10)',
      orbB: 'rgba(216, 180, 110, 0.08)',
    },
  },
  lavender: {
    id: 'lavender',
    name: 'Anadolu çayırı',
    tagline: 'Zeytin dalları, yabani lavanta ve ılık esinti',
    badge: 'A',
    iconName: 'leaf-outline',
    backgroundImage: AppImages.bgThemeMeadow,
    particleKind: 'fireflies',
    particleColors: ['#88A382', '#C5A96A', '#A88E9F', '#DCE3CF'],
    isDarkNative: false,
    primary: '#4E7A65',
    primaryDark: '#365A49',
    primaryLight: '#7EA592',
    accent: '#8C647E',
    accentLight: '#EAEFE8',
    floTeal: '#4E7A65',
    floTealLight: '#E5EEE8',
    gradient: ['#5A8972', '#3F6955'],
    previewGradient: ['#F7F4EC', '#E3E7D9', '#C8CEB8'],
    light: {
      background: '#F7F4EC',
      card: 'rgba(255, 253, 248, 0.92)',
      cardElevated: 'rgba(255, 254, 251, 0.96)',
      text: '#21261F',
      textSecondary: '#586254',
      textMuted: '#869082',
      border: '#E1E0D4',
      inputBg: '#EFECE2',
      tabBg: 'rgba(254, 252, 247, 0.95)',
      backdropGradient: ['rgba(247,244,236,0.16)', 'rgba(247,244,236,0.52)', 'rgba(247,244,236,0.22)'],
      veilTop: 'rgba(247, 244, 236, 0.22)',
      veilMid: 'rgba(247, 244, 236, 0.56)',
      veilBottom: 'rgba(247, 244, 236, 0.26)',
      orbA: 'rgba(136, 163, 130, 0.14)',
      orbB: 'rgba(197, 169, 106, 0.12)',
    },
    dark: {
      background: '#141915',
      card: 'rgba(28, 35, 30, 0.90)',
      cardElevated: 'rgba(35, 43, 37, 0.95)',
      text: '#F1F3EC',
      textSecondary: '#B3BCA9',
      textMuted: '#7F8876',
      border: '#2F3A31',
      inputBg: '#232C25',
      tabBg: 'rgba(22, 28, 23, 0.95)',
      backdropGradient: ['rgba(20,25,21,0.68)', 'rgba(20,25,21,0.82)', 'rgba(20,25,21,0.74)'],
      veilTop: 'rgba(20, 25, 21, 0.70)',
      veilMid: 'rgba(20, 25, 21, 0.84)',
      veilBottom: 'rgba(20, 25, 21, 0.76)',
      orbA: 'rgba(136, 163, 130, 0.12)',
      orbB: 'rgba(197, 169, 106, 0.10)',
    },
  },
  sunlit: {
    id: 'sunlit',
    name: 'Güneşli bahçe',
    tagline: 'Ilık sabah hüzmeleri ve toprak rengi dinginlik',
    badge: 'B',
    iconName: 'sunny-outline',
    backgroundImage: AppImages.bgThemeSunlit,
    particleKind: 'sunmotes',
    particleColors: ['#E6B16A', '#D78868', '#F2D399', '#C87153'],
    isDarkNative: false,
    primary: '#B95A42',
    primaryDark: '#8E3E2B',
    primaryLight: '#DC8B76',
    accent: '#C4813D',
    accentLight: '#F6EAE1',
    floTeal: '#4C7E6A',
    floTealLight: '#E5EFEA',
    gradient: ['#C86A50', '#A44832'],
    previewGradient: ['#FDF6EB', '#F6DFC3', '#E8B894'],
    light: {
      background: '#FBF5EC',
      card: 'rgba(255, 252, 247, 0.92)',
      cardElevated: 'rgba(255, 254, 250, 0.96)',
      text: '#2A1F1A',
      textSecondary: '#6A584E',
      textMuted: '#99867B',
      border: '#EBDFD1',
      inputBg: '#F4EBE0',
      tabBg: 'rgba(255, 252, 247, 0.95)',
      backdropGradient: ['rgba(251,245,236,0.16)', 'rgba(251,245,236,0.52)', 'rgba(251,245,236,0.24)'],
      veilTop: 'rgba(251, 245, 236, 0.22)',
      veilMid: 'rgba(251, 245, 236, 0.56)',
      veilBottom: 'rgba(251, 245, 236, 0.28)',
      orbA: 'rgba(230, 177, 106, 0.14)',
      orbB: 'rgba(215, 136, 104, 0.12)',
    },
    dark: {
      background: '#191410',
      card: 'rgba(36, 29, 24, 0.90)',
      cardElevated: 'rgba(45, 36, 30, 0.95)',
      text: '#F9F2EA',
      textSecondary: '#C2B1A4',
      textMuted: '#8D7C6F',
      border: '#3A2F27',
      inputBg: '#2D241E',
      tabBg: 'rgba(28, 22, 18, 0.95)',
      backdropGradient: ['rgba(25,20,16,0.68)', 'rgba(25,20,16,0.82)', 'rgba(25,20,16,0.74)'],
      veilTop: 'rgba(25, 20, 16, 0.70)',
      veilMid: 'rgba(25, 20, 16, 0.84)',
      veilBottom: 'rgba(25, 20, 16, 0.76)',
      orbA: 'rgba(230, 177, 106, 0.12)',
      orbB: 'rgba(215, 136, 104, 0.10)',
    },
  },
  ocean: {
    id: 'ocean',
    name: 'Ege sabahı',
    tagline: 'Yumuşak kıyı dalgaları ve dingin sabah sisi',
    badge: 'E',
    iconName: 'water-outline',
    backgroundImage: AppImages.bgThemeCoastal,
    particleKind: 'bubbles',
    particleColors: ['#82BEB8', '#9EC9D6', '#DFEFF0', '#C3D7CE'],
    isDarkNative: false,
    primary: '#2F7470',
    primaryDark: '#1F524F',
    primaryLight: '#68A5A1',
    accent: '#4F7E94',
    accentLight: '#E4F0EF',
    floTeal: '#2F7470',
    floTealLight: '#E4F0EF',
    gradient: ['#3B8782', '#26615D'],
    previewGradient: ['#F2F8F6', '#D9ECE9', '#B3D5D2'],
    light: {
      background: '#F3F7F5',
      card: 'rgba(252, 254, 253, 0.92)',
      cardElevated: 'rgba(255, 255, 255, 0.96)',
      text: '#192626',
      textSecondary: '#516665',
      textMuted: '#809493',
      border: '#DCE6E4',
      inputBg: '#E9F1EF',
      tabBg: 'rgba(252, 254, 253, 0.95)',
      backdropGradient: ['rgba(243,247,245,0.16)', 'rgba(243,247,245,0.52)', 'rgba(243,247,245,0.22)'],
      veilTop: 'rgba(243, 247, 245, 0.22)',
      veilMid: 'rgba(243, 247, 245, 0.56)',
      veilBottom: 'rgba(243, 247, 245, 0.22)',
      orbA: 'rgba(130, 190, 184, 0.14)',
      orbB: 'rgba(158, 201, 214, 0.12)',
    },
    dark: {
      background: '#10181A',
      card: 'rgba(23, 35, 37, 0.90)',
      cardElevated: 'rgba(30, 44, 47, 0.95)',
      text: '#EEF5F5',
      textSecondary: '#A8BFC0',
      textMuted: '#728A8C',
      border: '#27383B',
      inputBg: '#1D2C2F',
      tabBg: 'rgba(18, 28, 30, 0.95)',
      backdropGradient: ['rgba(16,24,26,0.68)', 'rgba(16,24,26,0.82)', 'rgba(16,24,26,0.74)'],
      veilTop: 'rgba(16, 24, 26, 0.70)',
      veilMid: 'rgba(16, 24, 26, 0.84)',
      veilBottom: 'rgba(16, 24, 26, 0.76)',
      orbA: 'rgba(104, 165, 161, 0.12)',
      orbB: 'rgba(130, 170, 190, 0.10)',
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
