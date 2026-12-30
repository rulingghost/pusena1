import React from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { LivingThemeBackdrop } from '@/src/components/LivingThemeBackdrop';
import { getEmbossedSlab, getRaisedMedallion } from '@/src/theme/embossed';
import { FloatingArt, RevealView, triggerHaptic } from '@/src/components/MotionKit';

/**
 * Shared human-crafted editorial screen shell with living painted backdrop,
 * soft tactile header, safe-area awareness, and optional scroll/refresh support.
 */
export function EditorialScreen({
  title,
  subtitle,
  kicker,
  onBack,
  hideBack = false,
  rightAction,
  subtleBackdrop = true,
  scrollable = true,
  refreshing,
  onRefresh,
  footer,
  children,
  contentContainerStyle,
  keyboardAware = false,
}: {
  title: string;
  subtitle?: string;
  kicker?: string;
  onBack?: () => void;
  hideBack?: boolean;
  rightAction?: React.ReactNode;
  subtleBackdrop?: boolean;
  scrollable?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
  contentContainerStyle?: StyleProp<ViewStyle>;
  keyboardAware?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors, isDark } = useTheme();

  const handleBack = () => {
    triggerHaptic('selection');
    if (onBack) onBack();
    else router.back();
  };

  const body = scrollable ? (
    <ScrollView
      contentContainerStyle={[
        styles.scrollContent,
        { paddingBottom: Math.max(insets.bottom + 32, 40) },
        contentContainerStyle,
      ]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={Boolean(refreshing)}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        ) : undefined
      }
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[{ flex: 1 }, contentContainerStyle]}>{children}</View>
  );

  const wrapped = keyboardAware ? (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {body}
      {footer}
    </KeyboardAvoidingView>
  ) : (
    <View style={{ flex: 1 }}>
      {body}
      {footer}
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LivingThemeBackdrop subtle={subtleBackdrop} />

      <RevealView delay={15} yOffset={8} style={[styles.header, { paddingTop: insets.top + 10 }]}>
        {!hideBack ? (
          <Pressable
            onPress={handleBack}
            style={({ pressed }) => [
              styles.backBtn,
              getRaisedMedallion(colors, isDark, 42),
              {
                opacity: pressed ? 0.8 : 1,
                transform: [{ scale: pressed ? 0.94 : 1 }],
              },
            ]}
            hitSlop={8}
            accessibilityLabel="Geri"
          >
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </Pressable>
        ) : null}

        <View style={styles.titleBlock}>
          {kicker ? (
            <Text
              style={[styles.kicker, { color: colors.primary }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
            >
              {kicker}
            </Text>
          ) : null}
          <Text
            style={[styles.title, { color: colors.text }]}
            numberOfLines={2}
            adjustsFontSizeToFit
            minimumFontScale={0.84}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text style={[styles.subtitle, { color: colors.textSecondary }]} numberOfLines={3}>
              {subtitle}
            </Text>
          ) : null}
        </View>

        {rightAction ? <View style={styles.rightSlot}>{rightAction}</View> : null}
      </RevealView>

      {wrapped}
    </View>
  );
}

/**
 * Editorial illustrated banner card with gentle breathing float motion.
 */
export function IllustratedBanner({
  image,
  kicker,
  title,
  subtitle,
  height = 152,
  style,
}: {
  image: ImageSourcePropType;
  kicker?: string;
  title: string;
  subtitle?: string;
  height?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <RevealView delay={40} style={style}>
      <FloatingArt amplitude={2.5} duration={4400}>
        <View
          style={[
            styles.bannerCard,
            {
              height,
              borderColor: colors.border,
              backgroundColor: colors.card,
            },
          ]}
        >
          <Image source={image} style={styles.bannerImg} resizeMode="cover" />
          <LinearGradient
            colors={['rgba(24,18,18,0.08)', 'rgba(24,16,18,0.68)']}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.bannerCopy}>
            {kicker ? <Text style={styles.bannerKicker}>{kicker}</Text> : null}
            <Text style={styles.bannerTitle} numberOfLines={2}>
              {title}
            </Text>
            {subtitle ? (
              <Text style={styles.bannerSubtitle} numberOfLines={2}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>
      </FloatingArt>
    </RevealView>
  );
}

/**
 * Sleek iOS / Xiaomi HyperOS inspired tonal gradient hero card with luminous icon badge
 * — eliminates repetitive raster imagery on secondary utility screens.
 */
export function EditorialHeroCard({
  icon = 'sparkles-outline',
  kicker,
  title,
  subtitle,
  tone = 'primary',
  style,
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  kicker?: string;
  title: string;
  subtitle?: string;
  tone?: 'primary' | 'teal' | 'accent';
  style?: StyleProp<ViewStyle>;
}) {
  const { colors, isDark } = useTheme();
  const accent =
    tone === 'teal'
      ? colors.floTeal
      : tone === 'accent'
        ? colors.accent
        : colors.primary;
  const gradColors: [string, string] = isDark
    ? [accent + '28', colors.cardElevated]
    : [accent + '1C', colors.cardElevated];

  return (
    <RevealView delay={35} style={style}>
      <LinearGradient
        colors={gradColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.heroGradientCard,
          getEmbossedSlab(colors, isDark, 26),
          { borderTopColor: isDark ? 'rgba(255,255,255,0.18)' : '#FFFFFF' },
        ]}
      >
        <View style={getRaisedMedallion(colors, isDark, 48, accent + '20')}>
          <Ionicons name={icon} size={22} color={accent} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          {kicker ? (
            <Text style={[styles.heroCardKicker, { color: accent }]} numberOfLines={1}>
              {kicker}
            </Text>
          ) : null}
          <Text style={[styles.heroCardTitle, { color: colors.text }]} numberOfLines={2}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={[styles.heroCardSub, { color: colors.textSecondary }]} numberOfLines={3}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </LinearGradient>
    </RevealView>
  );
}

/**
 * Editorial section header — creates typographic hierarchy without wrapping every block in a box.
 */
export function EditorialSectionHeader({
  title,
  subtitle,
  actionLabel,
  onAction,
  style,
}: {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.secRow, style]}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.secTitle, { color: colors.text }]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.secSubtitle, { color: colors.textMuted }]}>{subtitle}</Text>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable
          onPress={() => {
            triggerHaptic('selection');
            onAction();
          }}
          hitSlop={8}
        >
          <Text style={[styles.secAction, { color: colors.primary }]}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/**
 * Clean pill segmented tabs matching the living theme.
 */
export function EditorialPillTabs<T extends string>({
  items,
  activeKey,
  onChange,
  style,
}: {
  items: Array<{ key: T; label: string }>;
  activeKey: T;
  onChange: (key: T) => void;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.pillTabs,
        { backgroundColor: colors.card, borderColor: colors.border },
        style,
      ]}
    >
      {items.map((item) => {
        const active = item.key === activeKey;
        return (
          <Pressable
            key={item.key}
            onPress={() => {
              triggerHaptic('selection');
              onChange(item.key);
            }}
            style={[
              styles.pillTabItem,
              active && { backgroundColor: colors.primary },
            ]}
          >
            <Text
              style={[
                styles.pillTabText,
                {
                  color: active ? '#FFFFFF' : colors.textSecondary,
                  fontFamily: active ? Fonts.sansBold : Fonts.sansMedium,
                },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.78}
            >
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * Calm editorial empty state without neon boxes or emojis.
 */
export function EditorialEmptyState({
  icon = 'leaf-outline',
  title,
  message,
  actionLabel,
  onAction,
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.emptyWrap, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.emptyIconCircle, { backgroundColor: colors.accentLight }]}>
        <Ionicons name={icon} size={24} color={colors.primary} />
      </View>
      <Text style={[styles.emptyTitle, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.emptyMsg, { color: colors.textSecondary }]}>{message}</Text>
      {actionLabel && onAction ? (
        <Pressable
          onPress={() => {
            triggerHaptic('light');
            onAction();
          }}
          style={[styles.emptyBtn, { backgroundColor: colors.primary }]}
        >
          <Text style={styles.emptyBtnText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingBottom: 12,
    gap: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: { flex: 1 },
  kicker: {
    fontFamily: Fonts.sansBold,
    fontSize: 10.5,
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 1,
  },
  title: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 22,
    letterSpacing: -0.2,
  },
  subtitle: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12.5,
    marginTop: 2,
    lineHeight: 17,
  },
  rightSlot: { alignItems: 'flex-end', justifyContent: 'center' },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 4,
  },
  bannerCard: {
    borderRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 16,
  },
  bannerImg: { width: '100%', height: '100%' },
  bannerCopy: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 14,
  },
  bannerKicker: {
    fontFamily: Fonts.sansBold,
    fontSize: 10.5,
    letterSpacing: 1,
    color: 'rgba(255,255,255,0.88)',
    textTransform: 'uppercase',
    marginBottom: 3,
  },
  bannerTitle: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 19,
    lineHeight: 24,
    color: '#FFFFFF',
  },
  bannerSubtitle: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12.5,
    lineHeight: 17,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 3,
  },
  secRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    marginTop: 6,
    paddingHorizontal: 2,
  },
  secTitle: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 19,
    letterSpacing: -0.2,
  },
  secAction: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
  },
  pillTabs: {
    flexDirection: 'row',
    borderRadius: 16,
    borderWidth: 1,
    padding: 4,
    gap: 4,
    marginBottom: 14,
  },
  pillTabItem: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillTabText: { fontSize: 13 },
  emptyWrap: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 26,
    alignItems: 'center',
    marginVertical: 14,
  },
  emptyIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 6,
  },
  emptyMsg: {
    fontFamily: Fonts.sansRegular,
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 14,
  },
  emptyBtn: {
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 14,
  },
  emptyBtnText: {
    fontFamily: Fonts.sansBold,
    fontSize: 13.5,
    color: '#FFFFFF',
  },
  heroGradientCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 22,
    borderWidth: 1,
    marginBottom: 14,
  },
  heroIconMedallion: {
    width: 50,
    height: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCardKicker: {
    fontFamily: Fonts.sansBold,
    fontSize: 10,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
  },
  heroCardTitle: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 18,
    lineHeight: 23,
  },
  heroCardSub: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12.8,
    lineHeight: 18,
    marginTop: 1,
  },
  secSubtitle: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12,
    marginTop: 2,
  },
});
