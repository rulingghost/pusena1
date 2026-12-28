import React, { createContext, useContext, useState, useCallback, useEffect, useMemo } from 'react';
import { useColorScheme, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors } from '@/src/theme/colors';
import {
  LIVING_THEMES,
  type LivingThemeDefinition,
  type LivingThemeId,
} from '@/src/theme/livingThemes';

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

function buildColors(
  isDark: boolean,
  paletteKind: PaletteKind,
  livingThemeId: LivingThemeId,
): ThemeColors {
  const theme = LIVING_THEMES[livingThemeId] ?? LIVING_THEMES.sakura;
  const effectiveDark = theme.isDarkNative || isDark;
  const male = paletteKind === 'male';

  const surface = effectiveDark ? theme.dark : theme.light;
  const primary = male && livingThemeId === 'sakura' ? Colors.malePrimary : theme.primary;
  const primaryDark = male && livingThemeId === 'sakura' ? Colors.malePrimaryDark : theme.primaryDark;
  const primaryLight = male && livingThemeId === 'sakura' ? Colors.malePrimaryLight : theme.primaryLight;
  const accent = male && livingThemeId === 'sakura' ? Colors.maleAccent : theme.accent;
  const accentLight = male && livingThemeId === 'sakura' ? Colors.maleAccentLight : theme.accentLight;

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
    primary,
    primaryLight,
    primaryDark,
    pregnancy: Colors.pregnancy,
    period: primary,
    relationship: accent,
    community: Colors.community,
    danger: Colors.danger,
    success: Colors.success,
    warning: Colors.warning,
    white: Colors.white,
    black: Colors.black,
    accent,
    accentLight,
    floPink: accent,
    floPinkLight: accentLight,
    floTeal: theme.floTeal,
    floTealLight: theme.floTealLight,
    gradient: theme.gradient,
    gradientWarm: Colors.gradientWarm,
    gradientSoft: theme.gradient,
    peach: Colors.peach,
    lavender: Colors.lavender,
    mint: Colors.mint,
    blush: Colors.blush,
    lilac: Colors.lilac,
    roseGold: Colors.roseGold,
    skyBlue: Colors.skyBlue,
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
  const [themeMode, setThemeModeState] = useState<ThemeMode>('light');
  const [paletteKind, setPaletteKindState] = useState<PaletteKind>('female');
  const [livingThemeId, setLivingThemeState] = useState<LivingThemeId>('sakura');

  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem(THEME_KEY),
      AsyncStorage.getItem('pusena_palette_kind'),
      AsyncStorage.getItem(LIVING_THEME_KEY),
    ])
      .then(([theme, palette, living]) => {
        if (theme === 'light' || theme === 'dark' || theme === 'system') setThemeModeState(theme);
        if (palette === 'male' || palette === 'female') setPaletteKindState(palette);
        if (living && living in LIVING_THEMES) {
          setLivingThemeState(living as LivingThemeId);
        }
      })
      .catch(() => {});
  }, []);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setThemeModeState(mode);
    AsyncStorage.setItem(THEME_KEY, mode).catch(() => {});
  }, []);

  const setPaletteKind = useCallback((kind: PaletteKind) => {
    setPaletteKindState(kind);
    AsyncStorage.setItem('pusena_palette_kind', kind).catch(() => {});
  }, []);

  const setLivingTheme = useCallback((id: LivingThemeId) => {
    setLivingThemeState(id);
    AsyncStorage.setItem(LIVING_THEME_KEY, id).catch(() => {});
  }, []);

  const livingTheme = LIVING_THEMES[livingThemeId] ?? LIVING_THEMES.sakura;
  const rawDark = themeMode === 'system' ? systemScheme === 'dark' : themeMode === 'dark';
  const isDark = livingTheme.isDarkNative || rawDark;

  const colors = useMemo(
    () => buildColors(rawDark, paletteKind, livingThemeId),
    [rawDark, paletteKind, livingThemeId],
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
