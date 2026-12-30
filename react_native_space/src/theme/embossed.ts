import type { ViewStyle } from 'react-native';

/**
 * Legacy constant retained for backward compatibility with older components.
 * Active theme-aware components should rely on transparent PNG clay assets and
 * theme-derived embossed helpers below.
 */
export const CLAY_PORCELAIN_BG = '#FAF6F2';
export const CLAY_PORCELAIN_DARK_GLOW = '#F3ECE5';

interface ThemeColorLike {
  background?: string;
  card: string;
  cardElevated?: string;
  border: string;
  inputBg: string;
  primary: string;
  primaryDark: string;
  primaryLight?: string;
}

type Rgb = [number, number, number];

function clamp255(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function rgbToHex([r, g, b]: Rgb): string {
  const toHex = (v: number) => clamp255(v).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Parses `#RGB`, `#RRGGBB`, `rgb(...)`, and `rgba(...)` strings into solid RGB,
 * compositing translucent colors over `fallback`.
 */
export function parseColorToRgb(color: string | undefined, fallback: Rgb = [255, 255, 255]): Rgb {
  if (!color) return fallback;
  const trimmed = color.trim();

  if (trimmed.startsWith('#')) {
    const hex = trimmed.slice(1);
    if (hex.length === 3) {
      return [
        parseInt(hex[0] + hex[0], 16),
        parseInt(hex[1] + hex[1], 16),
        parseInt(hex[2] + hex[2], 16),
      ];
    }
    if (hex.length === 6 || hex.length === 8) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
      if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return fallback;
      return [
        clamp255(r * a + fallback[0] * (1 - a)),
        clamp255(g * a + fallback[1] * (1 - a)),
        clamp255(b * a + fallback[2] * (1 - a)),
      ];
    }
  }

  const rgbaMatch = trimmed.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
  if (rgbaMatch) {
    const r = Number(rgbaMatch[1]);
    const g = Number(rgbaMatch[2]);
    const b = Number(rgbaMatch[3]);
    const a = rgbaMatch[4] !== undefined ? Math.max(0, Math.min(1, Number(rgbaMatch[4]))) : 1;
    return [
      clamp255(r * a + fallback[0] * (1 - a)),
      clamp255(g * a + fallback[1] * (1 - a)),
      clamp255(b * a + fallback[2] * (1 - a)),
    ];
  }

  return fallback;
}

/**
 * Linearly mixes two colors (`t = 0` -> `a`, `t = 1` -> `b`) and returns `#RRGGBB`.
 */
export function mixRgbToHex(a: Rgb, b: Rgb, t: number): string {
  const k = Math.max(0, Math.min(1, t));
  return rgbToHex([
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
    a[2] + (b[2] - a[2]) * k,
  ]);
}

const WHITE: Rgb = [255, 255, 255];
const BLACK: Rgb = [0, 0, 0];

/**
 * Theme-aware tactile 3D embossed ("kabartmalı") claymorphic card slab.
 * Derives surface, highlight rim, side walls, bottom bevel lip, and ambient shadow
 * strictly from the active theme's Light or Dark palette.
 */
export function getEmbossedSlab(
  colors: ThemeColorLike,
  isDark: boolean,
  radius = 28,
): ViewStyle {
  const baseBg = parseColorToRgb(colors.background, isDark ? [18, 16, 22] : [248, 245, 243]);
  const surfaceRgb = parseColorToRgb(colors.cardElevated ?? colors.card, baseBg);
  const borderRgb = parseColorToRgb(colors.border, surfaceRgb);
  const primaryDarkRgb = parseColorToRgb(colors.primaryDark, isDark ? BLACK : [90, 75, 85]);
  const primaryLightRgb = parseColorToRgb(colors.primaryLight ?? '#FFFFFF', WHITE);

  const surfaceHex = rgbToHex(surfaceRgb);

  if (isDark) {
    return {
      backgroundColor: surfaceHex,
      borderRadius: radius,
      borderTopWidth: 1.6,
      borderLeftWidth: 1.1,
      borderRightWidth: 1.1,
      borderBottomWidth: 4.5,
      borderTopColor: mixRgbToHex(surfaceRgb, primaryLightRgb, 0.22),
      borderLeftColor: mixRgbToHex(surfaceRgb, WHITE, 0.1),
      borderRightColor: mixRgbToHex(surfaceRgb, BLACK, 0.36),
      borderBottomColor: mixRgbToHex(baseBg, BLACK, 0.65),
      shadowColor: '#000000',
      shadowOpacity: 0.44,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 8 },
      elevation: 6,
    };
  }

  return {
    backgroundColor: surfaceHex,
    borderRadius: radius,
    borderTopWidth: 1.8,
    borderLeftWidth: 1.2,
    borderRightWidth: 1.2,
    borderBottomWidth: 4.5,
    borderTopColor: '#FFFFFF',
    borderLeftColor: mixRgbToHex(surfaceRgb, WHITE, 0.65),
    borderRightColor: mixRgbToHex(surfaceRgb, borderRgb, 0.75),
    borderBottomColor: mixRgbToHex(borderRgb, primaryDarkRgb, 0.22),
    shadowColor: mixRgbToHex(primaryDarkRgb, [26, 24, 32], 0.5),
    shadowOpacity: 0.14,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
  };
}

/**
 * Theme-aware recessed / engraved 3D well used for text inputs, cycle metric cells,
 * timeline chips, and callout boxes.
 */
export function getRecessedWell(
  colors: ThemeColorLike,
  isDark: boolean,
  focused = false,
  radius = 22,
): ViewStyle {
  const baseBg = parseColorToRgb(colors.background, isDark ? [18, 16, 22] : [248, 245, 243]);
  const wellRgb = parseColorToRgb(colors.inputBg, baseBg);
  const borderRgb = parseColorToRgb(colors.border, wellRgb);
  const primaryDarkRgb = parseColorToRgb(colors.primaryDark, isDark ? BLACK : [90, 75, 85]);

  if (isDark) {
    const darkWell = mixRgbToHex(wellRgb, baseBg, 0.35);
    return {
      backgroundColor: darkWell,
      borderRadius: radius,
      borderTopWidth: 2,
      borderLeftWidth: 1.3,
      borderRightWidth: 1,
      borderBottomWidth: 1.5,
      borderTopColor: focused ? colors.primary : mixRgbToHex(baseBg, BLACK, 0.68),
      borderLeftColor: focused ? colors.primary : mixRgbToHex(baseBg, BLACK, 0.5),
      borderRightColor: focused ? colors.primary : mixRgbToHex(wellRgb, WHITE, 0.08),
      borderBottomColor: focused ? colors.primary : mixRgbToHex(wellRgb, WHITE, 0.14),
    };
  }

  return {
    backgroundColor: rgbToHex(wellRgb),
    borderRadius: radius,
    borderTopWidth: 2,
    borderLeftWidth: 1.3,
    borderRightWidth: 1,
    borderBottomWidth: 1.5,
    borderTopColor: focused ? colors.primary : mixRgbToHex(borderRgb, primaryDarkRgb, 0.2),
    borderLeftColor: focused ? colors.primary : mixRgbToHex(borderRgb, primaryDarkRgb, 0.12),
    borderRightColor: focused ? colors.primary : mixRgbToHex(wellRgb, WHITE, 0.55),
    borderBottomColor: focused ? colors.primary : '#FFFFFF',
  };
}

/**
 * Plump raised circular 3D medallion derived from `accentBg` or the active theme's
 * elevated surface & bevels.
 */
export function getRaisedMedallion(
  colors: ThemeColorLike,
  isDark: boolean,
  size = 40,
  accentBg?: string,
): ViewStyle {
  const baseBg = parseColorToRgb(colors.background, isDark ? [18, 16, 22] : [248, 245, 243]);
  const cardRgb = parseColorToRgb(colors.cardElevated ?? colors.card, baseBg);
  const borderRgb = parseColorToRgb(colors.border, cardRgb);
  const primaryDarkRgb = parseColorToRgb(colors.primaryDark, isDark ? BLACK : [90, 75, 85]);

  const bgRgb = accentBg
    ? parseColorToRgb(accentBg, cardRgb)
    : isDark
      ? parseColorToRgb(mixRgbToHex(cardRgb, WHITE, 0.05), cardRgb)
      : WHITE;

  return {
    width: size,
    height: size,
    borderRadius: size / 2,
    backgroundColor: accentBg ?? rgbToHex(bgRgb),
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: 1.4,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 3,
    borderTopColor: isDark ? mixRgbToHex(bgRgb, WHITE, 0.24) : mixRgbToHex(bgRgb, WHITE, 0.85),
    borderLeftColor: isDark ? mixRgbToHex(bgRgb, WHITE, 0.12) : mixRgbToHex(bgRgb, WHITE, 0.55),
    borderRightColor: isDark ? mixRgbToHex(bgRgb, BLACK, 0.28) : mixRgbToHex(borderRgb, bgRgb, 0.45),
    borderBottomColor: isDark
      ? mixRgbToHex(accentBg ? bgRgb : baseBg, BLACK, accentBg ? 0.35 : 0.65)
      : mixRgbToHex(accentBg ? bgRgb : borderRgb, primaryDarkRgb, accentBg ? 0.28 : 0.24),
    shadowColor: isDark ? '#000000' : mixRgbToHex(primaryDarkRgb, [26, 24, 32], 0.5),
    shadowOpacity: isDark ? 0.36 : 0.14,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  };
}

/**
 * Tactile 3D pill button surface with bright top specular rim & deep bottom lip.
 */
export function getEmbossedPillButton(
  bgColor: string,
  lipColor: string,
  isDark: boolean,
): ViewStyle {
  return {
    backgroundColor: bgColor,
    borderTopWidth: 1.5,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 4.5,
    borderTopColor: isDark ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.52)',
    borderLeftColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.24)',
    borderRightColor: isDark ? 'rgba(0,0,0,0.22)' : 'rgba(0,0,0,0.08)',
    borderBottomColor: lipColor,
    shadowColor: lipColor === 'transparent' ? '#000000' : lipColor,
    shadowOpacity: isDark ? 0.4 : 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  };
}
