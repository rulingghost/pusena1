import AsyncStorage from '@react-native-async-storage/async-storage';
import type { QueryClient } from '@tanstack/react-query';
import { getSecureItem } from '@/src/utils/secureStorage';
import { hydrateQueryCache, setCurrentCacheUserId } from '@/src/api/queryPersist';
import { applyLoadedApiBase } from '@/src/api/apiBase';
import { setMediaAuthToken } from '@/src/utils/mediaUrl';
import { LIVING_THEMES, type LivingThemeId } from '@/src/theme/livingThemes';
import type { UserResponseDto } from '@/src/api/generated/schemas';

export const BOOT_KEYS = {
  apiBase: 'api_base_url',
  onboardingSeen: '@pusena_intro_seen_v1',
  authUser: 'cached_auth_user',
  themeMode: 'bloom_theme_mode',
  paletteKind: 'pusena_palette_kind',
  livingTheme: 'pusena_living_theme_v1',
  livingThemeManual: 'pusena_living_theme_manual_v1',
} as const;

export interface BootSnapshot {
  hydrated: boolean;
  token: string | null;
  cachedUser: UserResponseDto | null;
  hasSeenOnboarding: boolean;
  themeMode: 'system' | 'light' | 'dark';
  paletteKind: 'female' | 'male';
  livingThemeId: LivingThemeId;
  hasManualTheme: boolean;
}

const DEFAULT_SNAPSHOT: BootSnapshot = {
  hydrated: false,
  token: null,
  cachedUser: null,
  hasSeenOnboarding: false,
  themeMode: 'light',
  paletteKind: 'female',
  livingThemeId: 'sakura',
  hasManualTheme: false,
};

let snapshot: BootSnapshot = DEFAULT_SNAPSHOT;
let bootPromise: Promise<BootSnapshot> | null = null;
let hydratedQueryUserId: string | null = null;

function safeParseUser(raw: string | null): UserResponseDto | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as UserResponseDto;
  } catch {
    return null;
  }
}

export function getBootSnapshot(): BootSnapshot {
  return snapshot;
}

export function markQueryHydratedForUser(userId: string | null) {
  hydratedQueryUserId = userId;
}

export function getHydratedQueryUserId(): string | null {
  return hydratedQueryUserId;
}

/**
 * Parallelized cold-start preloader executed once before hiding the splash screen.
 * Reads all boot AsyncStorage keys in a single `multiGet`, loads auth token from
 * SecureStore in parallel, hydrates the user's React Query cache immediately so
 * Home renders in 0ms with zero loading spinner flash, and warms the API base.
 */
export function preloadBootState(queryClient: QueryClient): Promise<BootSnapshot> {
  if (bootPromise) return bootPromise;

  bootPromise = (async () => {
    try {
      const [entries, token] = await Promise.all([
        AsyncStorage.multiGet([
          BOOT_KEYS.apiBase,
          BOOT_KEYS.onboardingSeen,
          BOOT_KEYS.authUser,
          BOOT_KEYS.themeMode,
          BOOT_KEYS.paletteKind,
          BOOT_KEYS.livingTheme,
          BOOT_KEYS.livingThemeManual,
        ]).catch(() => [] as readonly (readonly [string, string | null])[]),
        getSecureItem('auth_token').catch(() => null),
      ]);

      const map = new Map<string, string | null>(entries);
      applyLoadedApiBase(map.get(BOOT_KEYS.apiBase) ?? null);

      const rawThemeMode = map.get(BOOT_KEYS.themeMode);
      const themeMode: 'system' | 'light' | 'dark' =
        rawThemeMode === 'light' || rawThemeMode === 'dark' || rawThemeMode === 'system'
          ? rawThemeMode
          : 'light';

      const rawPalette = map.get(BOOT_KEYS.paletteKind);
      const paletteKind: 'female' | 'male' =
        rawPalette === 'male' || rawPalette === 'female' ? rawPalette : 'female';

      const hasManualTheme = map.get(BOOT_KEYS.livingThemeManual) === '1';
      const rawLiving = map.get(BOOT_KEYS.livingTheme);
      const livingThemeId: LivingThemeId =
        rawLiving && rawLiving in LIVING_THEMES
          ? (rawLiving as LivingThemeId)
          : paletteKind === 'male'
            ? 'ocean'
            : 'sakura';

      const cachedUser = token ? safeParseUser(map.get(BOOT_KEYS.authUser) ?? null) : null;
      const hasSeenOnboarding = map.get(BOOT_KEYS.onboardingSeen) === 'true';

      if (token && cachedUser?.id) {
        setMediaAuthToken(token);
        setCurrentCacheUserId(cachedUser.id);
        await hydrateQueryCache(queryClient, cachedUser.id);
        hydratedQueryUserId = cachedUser.id;
      } else {
        setMediaAuthToken(null);
      }

      snapshot = {
        hydrated: true,
        token,
        cachedUser,
        hasSeenOnboarding,
        themeMode,
        paletteKind,
        livingThemeId,
        hasManualTheme,
      };
      return snapshot;
    } catch {
      snapshot = { ...DEFAULT_SNAPSHOT, hydrated: true };
      return snapshot;
    }
  })();

  return bootPromise;
}
