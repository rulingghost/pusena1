import React, { createContext, useContext, useState, useCallback, useEffect, useMemo } from 'react';
import { useColorScheme, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors } from '@/src/theme/colors';
import {
  LIVING_THEMES,
  type LivingThemeDefinition,
  type LivingThemeId,
} from '@/src/theme/livingThemes';
import { getBootSnapshot } from '@/src/utils/bootCache';

type ThemeMode = 'system' | 'light' | 'dark';
export type PaletteKind = 'female' | 'male';

export type ThemeColors = typeof Colors.light & {
  primary: string;
  primaryLight: string;
  primaryDark: string;
  pregnancy: string;
  period: string;
  relationship: string;
  community: string;
  danger: string;
  success: string;
  warning: string;
  white: string;
  black: string;
  accent: string;
  accentLight: string;
  floPink: string;
  floPinkLight: string;
  floTeal: string;
  floTealLight: string;
  gradient: readonly [string, string];
  gradientWarm: readonly [string, string];
  gradientSoft: readonly [string, string];
  peach: string;
  lavender: string;
  mint: string;
  blush: string;
  lilac: string;
  roseGold: string;
  skyBlue: string;
  cardElevated: string;
  tabBg: string;
  backdropGradient: readonly [string, string, string];
  orbA: string;
  orbB: string;
};

interface ThemeContextType {
  isDark: boolean;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  paletteKind: PaletteKind;
  setPaletteKind: (kind: PaletteKind) => void;
  livingThemeId: LivingThemeId;
  setLivingTheme: (id: LivingThemeId) => void;
  livingTheme: LivingThemeDefinition;
  colors: ThemeColors;
}

const THEME_KEY = 'bloom_theme_mode';
const LIVING_THEME_KEY = 'pusena_living_theme_v1';
const LIVING_THEME_MANUAL_KEY = 'pusena_living_theme_manual_v1';

function buildColors(
  isDark: boolean,
  _paletteKind: PaletteKind,
  livingThemeId: LivingThemeId,
): ThemeColors {
  const theme = LIVING_THEMES[livingThemeId] ?? LIVING_THEMES.sakura;
  const surface = isDark ? theme.dark : theme.light;

  return {
    background: surface.background,
    card: surface.card,
    cardElevated: surface.cardElevated,
    text: surface.text,
    textSecondary: surface.textSecondary,
    textMuted: surface.textMuted,
    border: surface.border,
    inputBg: surface.inputBg,
    tabBg: surface.tabBg,
    backdropGradient: surface.backdropGradient,
    orbA: surface.orbA,
    orbB: surface.orbB,
    primary: surface.primary,
    primaryLight: surface.primaryLight,
    primaryDark: surface.primaryDark,
    pregnancy: isDark ? '#E3A468' : Colors.pregnancy,
    period: surface.primary,
    relationship: surface.accent,
    community: surface.floTeal,
    danger: isDark ? '#E57373' : Colors.danger,
    success: isDark ? '#66BB8A' : Colors.success,
    warning: isDark ? '#E8B25D' : Colors.warning,
    white: Colors.white,
    black: Colors.black,
    accent: surface.accent,
    accentLight: surface.accentLight,
    floPink: surface.accent,
    floPinkLight: surface.accentLight,
    floTeal: surface.floTeal,
    floTealLight: surface.floTealLight,
    gradient: surface.gradient,
    gradientWarm: isDark
      ? ([surface.primary, surface.accent] as const)
      : Colors.gradientWarm,
    gradientSoft: surface.gradient,
    peach: isDark ? 'rgba(232, 168, 140, 0.16)' : Colors.peach,
    lavender: isDark ? 'rgba(180, 160, 215, 0.16)' : Colors.lavender,
    mint: isDark ? 'rgba(110, 194, 168, 0.16)' : Colors.mint,
    blush: isDark ? 'rgba(235, 134, 158, 0.16)' : Colors.blush,
    lilac: isDark ? 'rgba(194, 164, 218, 0.16)' : Colors.lilac,
    roseGold: isDark ? 'rgba(221, 169, 177, 0.22)' : Colors.roseGold,
    skyBlue: isDark ? 'rgba(128, 184, 218, 0.16)' : Colors.skyBlue,
  };
}

const DEFAULT_COLORS = buildColors(false, 'female', 'sakura');

const ThemeContext = createContext<ThemeContextType>({
  isDark: false,
  themeMode: 'light',
  setThemeMode: () => {},
  paletteKind: 'female',
  setPaletteKind: () => {},
  livingThemeId: 'sakura',
  setLivingTheme: () => {},
  livingTheme: LIVING_THEMES.sakura,
  colors: DEFAULT_COLORS,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const initialBoot = getBootSnapshot();
  const [themeMode, setThemeModeState] = useState<ThemeMode>(initialBoot.themeMode);
  const [paletteKind, setPaletteKindState] = useState<PaletteKind>(initialBoot.paletteKind);
  const [livingThemeId, setLivingThemeState] = useState<LivingThemeId>(initialBoot.livingThemeId);
  const [hasManualTheme, setHasManualTheme] = useState(initialBoot.hasManualTheme);

  useEffect(() => {
    if (getBootSnapshot().hydrated) {
      const snap = getBootSnapshot();
      setThemeModeState(snap.themeMode);
      setPaletteKindState(snap.paletteKind);
      setLivingThemeState(snap.livingThemeId);
      setHasManualTheme(snap.hasManualTheme);
      return;
    }
    Promise.all([
      AsyncStorage.getItem(THEME_KEY),
      AsyncStorage.getItem('pusena_palette_kind'),
      AsyncStorage.getItem(LIVING_THEME_KEY),
      AsyncStorage.getItem(LIVING_THEME_MANUAL_KEY),
    ])
      .then(([theme, palette, living, manual]) => {
        if (theme === 'light' || theme === 'dark' || theme === 'system') setThemeModeState(theme);
        if (palette === 'male' || palette === 'female') setPaletteKindState(palette);
        if (manual === '1') setHasManualTheme(true);
        if (living && living in LIVING_THEMES) {
          setLivingThemeState(living as LivingThemeId);
        } else if (palette === 'male') {
          setLivingThemeState('ocean');
        }
      })
      .catch(() => {});
  }, []);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setThemeModeState(mode);
    AsyncStorage.setItem(THEME_KEY, mode).catch(() => {});
  }, []);

  const setPaletteKind = useCallback(
    (kind: PaletteKind) => {
      setPaletteKindState(kind);
      AsyncStorage.setItem('pusena_palette_kind', kind).catch(() => {});
      if (!hasManualTheme) {
        const autoTheme: LivingThemeId = kind === 'male' ? 'ocean' : 'sakura';
        setLivingThemeState(autoTheme);
      }
    },
    [hasManualTheme],
  );

  const setLivingTheme = useCallback((id: LivingThemeId) => {
    setHasManualTheme(true);
    setLivingThemeState(id);
    AsyncStorage.setItem(LIVING_THEME_KEY, id).catch(() => {});
    AsyncStorage.setItem(LIVING_THEME_MANUAL_KEY, '1').catch(() => {});
  }, []);

  const livingTheme = LIVING_THEMES[livingThemeId] ?? LIVING_THEMES.sakura;
  const isDark = themeMode === 'system' ? systemScheme === 'dark' : themeMode === 'dark';

  const colors = useMemo(
    () => buildColors(isDark, paletteKind, livingThemeId),
    [isDark, paletteKind, livingThemeId],
  );

  return (
    <ThemeContext.Provider
      value={{
        isDark,
        themeMode,
        setThemeMode,
        paletteKind,
        setPaletteKind,
        livingThemeId,
        setLivingTheme,
        livingTheme,
        colors,
      }}
    >
      <View style={{ flex: 1, backgroundColor: colors.background }}>{children}</View>
    </ThemeContext.Provider>
  );
}

export function useAppTheme() {
  return useContext(ThemeContext);
}
