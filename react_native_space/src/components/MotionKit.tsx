import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
  ActivityIndicator,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { LIVING_THEME_LIST, type LivingThemeId } from '@/src/theme/livingThemes';

export function triggerHaptic(kind: 'light' | 'medium' | 'success' | 'selection' = 'light') {
  if (Platform.OS === 'web') return;
  try {
    if (kind === 'selection') {
      Haptics.selectionAsync().catch(() => {});
    } else if (kind === 'success') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } else if (kind === 'medium') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  } catch {}
}

/**
 * Staggered silky entrance wrapper (Fade + Gentle Slide Up + Subtle Scale).
 * Eliminates harsh instant pops when screens or cards appear.
 */
export function RevealView({
  children,
  delay = 0,
  yOffset = 18,
  duration = 420,
  style,
}: {
  children: React.ReactNode;
  delay?: number;
  yOffset?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(yOffset)).current;
  const scale = useRef(new Animated.Value(0.975)).current;

  useEffect(() => {
    const anim = Animated.sequence([
      Animated.delay(delay),
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(translateY, {
          toValue: 0,
          tension: 68,
          friction: 11,
          useNativeDriver: true,
        }),
        Animated.spring(scale, {
          toValue: 1,
          tension: 75,
          friction: 11,
          useNativeDriver: true,
        }),
      ]),
    ]);
    anim.start();
    return () => anim.stop();
  }, [delay, duration, opacity, scale, translateY]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity,
          transform: [{ translateY }, { scale }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/**
 * Gentle continuous floating / breathing motion for hand-painted illustrations.
 */
export function FloatingArt({
  children,
  amplitude = 5,
  duration = 3400,
  style,
}: {
  children: React.ReactNode;
  amplitude?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [duration, floatAnim]);

  const translateY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -amplitude],
  });
  const scale = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.016],
  });

  return (
    <Animated.View style={[style, { transform: [{ translateY }, { scale }] }]}>
      {children}
    </Animated.View>
  );
}

/**
 * Duolingo-style tactile 3D button with crisp spring depression & haptic feedback.
 */
export function SpringButton({
  title,
  onPress,
  icon,
  variant = 'primary',
  color,
  lipColor,
  loading = false,
  disabled = false,
  haptic = 'light',
  style,
  children,
}: {
  title?: string;
  onPress?: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  variant?: 'primary' | 'secondary' | 'soft' | 'ghost';
  color?: string;
  lipColor?: string;
  loading?: boolean;
  disabled?: boolean;
  haptic?: 'light' | 'medium' | 'success' | 'selection';
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}) {
  const { colors, isDark } = useTheme();
  const scale = useRef(new Animated.Value(1)).current;
  const pressY = useRef(new Animated.Value(0)).current;

  const bg =
    color ??
    (variant === 'primary'
      ? colors.primary
      : variant === 'soft'
        ? colors.accentLight
        : variant === 'secondary'
          ? colors.card
          : 'transparent');

  const bottomLip =
    lipColor ??
    (variant === 'primary'
      ? colors.primaryDark
      : variant === 'soft'
        ? colors.border
        : variant === 'secondary'
          ? colors.border
          : 'transparent');

  const textColor =
    variant === 'primary'
      ? '#FFFFFF'
      : variant === 'soft'
        ? colors.primary
        : colors.text;

  const handlePressIn = () => {
    Animated.parallel([
      Animated.spring(scale, { toValue: 0.962, speed: 40, bounciness: 4, useNativeDriver: true }),
      Animated.timing(pressY, { toValue: 2.5, duration: 70, useNativeDriver: true }),
    ]).start();
  };

  const handlePressOut = () => {
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, speed: 22, bounciness: 10, useNativeDriver: true }),
      Animated.spring(pressY, { toValue: 0, speed: 26, bounciness: 8, useNativeDriver: true }),
    ]).start();
  };

  const handlePress = () => {
    if (disabled || loading) return;
    triggerHaptic(haptic);
    onPress?.();
  };

  const has3DLip = variant === 'primary' || variant === 'secondary' || variant === 'soft';

  return (
    <Animated.View style={[{ transform: [{ scale }, { translateY: pressY }] }, style]}>
      <Pressable
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled || loading}
        style={[
          styles.springBtnBase,
          {
            backgroundColor: bg,
            borderColor: variant === 'secondary' ? colors.border : 'transparent',
            borderWidth: variant === 'secondary' ? 1.2 : 0,
            borderBottomWidth: has3DLip ? (variant === 'primary' ? 4 : 3) : 0,
            borderBottomColor: bottomLip,
            opacity: disabled ? 0.58 : 1,
          },
          variant === 'primary' && !isDark && styles.primaryShadow,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={textColor} />
        ) : children ? (
          children
        ) : (
          <View style={styles.btnInner}>
            {icon ? <Ionicons name={icon} size={18} color={textColor} /> : null}
            {title ? <Text style={[styles.btnText, { color: textColor }]}>{title}</Text> : null}
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

/**
 * Tactile spring card with gentle entrance + press bounce.
 */
export function SpringCard({
  children,
  onPress,
  delay = 0,
  style,
  haptic = 'light',
}: {
  children: React.ReactNode;
  onPress?: () => void;
  delay?: number;
  style?: StyleProp<ViewStyle>;
  haptic?: 'light' | 'selection';
}) {
  const scale = useRef(new Animated.Value(1)).current;

  const onPressIn = () => {
    if (!onPress) return;
    Animated.spring(scale, { toValue: 0.972, speed: 38, bounciness: 4, useNativeDriver: true }).start();
  };

  const onPressOut = () => {
    if (!onPress) return;
    Animated.spring(scale, { toValue: 1, speed: 22, bounciness: 10, useNativeDriver: true }).start();
  };

  const handlePress = () => {
    if (!onPress) return;
    triggerHaptic(haptic);
    onPress();
  };

  const inner = onPress ? (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable onPress={handlePress} onPressIn={onPressIn} onPressOut={onPressOut} style={style}>
        {children}
      </Pressable>
    </Animated.View>
  ) : (
    <View style={style}>{children}</View>
  );

  if (delay > 0) {
    return <RevealView delay={delay}>{inner}</RevealView>;
  }
  return inner;
}

const BURST_ITEMS = [
  { angle: -85, dist: 96, emoji: '✨' },
  { angle: -55, dist: 112, emoji: '🌸' },
  { angle: -25, dist: 104, emoji: '💛' },
  { angle: 10, dist: 110, emoji: '✨' },
  { angle: 40, dist: 94, emoji: '🌷' },
  { angle: 75, dist: 108, emoji: '💖' },
  { angle: 115, dist: 92, emoji: '✨' },
  { angle: 150, dist: 106, emoji: '🌸' },
  { angle: -120, dist: 100, emoji: '💫' },
  { angle: -155, dist: 95, emoji: '🌷' },
];

/**
 * Duolingo-style joyful burst of sparkles & petals on positive actions.
 */
export function CelebrationBurst({ triggerKey }: { triggerKey: number }) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (triggerKey <= 0) return;
    triggerHaptic('success');
    anim.setValue(0);
    Animated.timing(anim, {
      toValue: 1,
      duration: 920,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [triggerKey, anim]);

  if (triggerKey <= 0) return null;

  return (
    <View style={styles.burstOverlay} pointerEvents="none">
      {BURST_ITEMS.map((item, idx) => {
        const rad = (item.angle * Math.PI) / 180;
        const tx = Math.cos(rad) * item.dist;
        const ty = Math.sin(rad) * item.dist - 24;
        const translateX = anim.interpolate({ inputRange: [0, 1], outputRange: [0, tx] });
        const translateY = anim.interpolate({
          inputRange: [0, 0.55, 1],
          outputRange: [0, ty, ty + 48],
        });
        const scale = anim.interpolate({
          inputRange: [0, 0.25, 0.75, 1],
          outputRange: [0.2, 1.25, 1, 0.3],
        });
        const opacity = anim.interpolate({
          inputRange: [0, 0.12, 0.72, 1],
          outputRange: [0, 1, 0.9, 0],
        });

        return (
          <Animated.Text
            key={idx}
            style={[
              styles.burstEmoji,
              {
                opacity,
                transform: [{ translateX }, { translateY }, { scale }],
              },
            ]}
          >
            {item.emoji}
          </Animated.Text>
        );
      })}
    </View>
  );
}

/**
 * Silky spring bottom-sheet modal (soft backdrop fade + gentle rise).
 */
export function SmoothModalSheet({
  visible,
  onClose,
  children,
  title,
  subtitle,
}: {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
}) {
  const { colors } = useTheme();
  const backdrop = useRef(new Animated.Value(0)).current;
  const sheetY = useRef(new Animated.Value(360)).current;

  useEffect(() => {
    if (visible) {
      backdrop.setValue(0);
      sheetY.setValue(360);
      Animated.parallel([
        Animated.timing(backdrop, {
          toValue: 1,
          duration: 240,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.spring(sheetY, {
          toValue: 0,
          tension: 62,
          friction: 11,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, backdrop, sheetY]);

  const handleClose = () => {
    triggerHaptic('selection');
    Animated.parallel([
      Animated.timing(backdrop, { toValue: 0, duration: 180, useNativeDriver: true }),
      Animated.timing(sheetY, { toValue: 340, duration: 200, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
    ]).start(() => onClose());
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={handleClose}>
      <View style={styles.sheetRoot}>
        <Animated.View style={[styles.sheetBackdrop, { opacity: backdrop }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
        </Animated.View>
        <Animated.View
          style={[
            styles.sheetCard,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              transform: [{ translateY: sheetY }],
            },
          ]}
        >
          <View style={[styles.sheetHandle, { backgroundColor: colors.border }]} />
          {(title || subtitle) && (
            <View style={styles.sheetHeader}>
              <View style={{ flex: 1 }}>
                {title ? <Text style={[styles.sheetTitle, { color: colors.text }]}>{title}</Text> : null}
                {subtitle ? (
                  <Text style={[styles.sheetSubtitle, { color: colors.textSecondary }]}>{subtitle}</Text>
                ) : null}
              </View>
              <Pressable
                onPress={handleClose}
                style={[styles.sheetCloseBtn, { backgroundColor: colors.inputBg }]}
                hitSlop={10}
              >
                <Ionicons name="close" size={18} color={colors.textSecondary} />
              </Pressable>
            </View>
          )}
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

/**
 * Xiaomi-Themes-inspired Living Theme Chooser Modal.
 */
export function ThemePickerSheet({
  visible,
  onClose,
  onSelectTheme,
}: {
  visible: boolean;
  onClose: () => void;
  onSelectTheme?: (id: LivingThemeId) => void;
}) {
  const { colors, livingThemeId, setLivingTheme } = useTheme();

  const pick = (id: LivingThemeId) => {
    triggerHaptic('success');
    setLivingTheme(id);
    onSelectTheme?.(id);
  };

  return (
    <SmoothModalSheet
      visible={visible}
      onClose={onClose}
      title="Canlı Temalar"
      subtitle="Arka planda hareket eden atmosferini seç"
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ gap: 12, paddingBottom: 18 }}
        style={{ maxHeight: 420 }}
      >
        {LIVING_THEME_LIST.map((theme) => {
          const active = livingThemeId === theme.id;
          return (
            <Pressable
              key={theme.id}
              onPress={() => pick(theme.id)}
              style={[
                styles.themeRowCard,
                {
                  backgroundColor: colors.cardElevated,
                  borderColor: active ? theme.primary : colors.border,
                  borderWidth: active ? 2 : 1,
                },
              ]}
            >
              <LinearGradient
                colors={theme.previewGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.themeSwatch}
              >
                <Text style={{ fontSize: 22 }}>{theme.badge}</Text>
              </LinearGradient>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={[styles.themeRowName, { color: colors.text }]}>{theme.name}</Text>
                  {active && (
                    <View style={[styles.activePill, { backgroundColor: theme.primary }]}>
                      <Text style={styles.activePillText}>Aktif</Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.themeRowDesc, { color: colors.textSecondary }]}>
                  {theme.tagline}
                </Text>
              </View>
              <Ionicons
                name={active ? 'checkmark-circle' : 'ellipse-outline'}
                size={22}
                color={active ? theme.primary : colors.textMuted}
              />
            </Pressable>
          );
        })}
      </ScrollView>
    </SmoothModalSheet>
  );
}

const styles = StyleSheet.create({
  springBtnBase: {
    minHeight: 54,
    borderRadius: 18,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryShadow: {
    shadowColor: '#2B161C',
    shadowOpacity: 0.14,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  btnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnText: {
    fontFamily: Fonts.sansBold,
    fontSize: 15,
    letterSpacing: 0.15,
  },
  burstOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 99,
  },
  burstEmoji: {
    position: 'absolute',
    fontSize: 22,
  },
  sheetRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheetBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(18, 12, 20, 0.48)',
  },
  sheetCard: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    paddingHorizontal: 22,
    paddingTop: 10,
    paddingBottom: 28,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: -6 },
    elevation: 18,
  },
  sheetHandle: {
    width: 42,
    height: 4.5,
    borderRadius: 3,
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 10,
  },
  sheetTitle: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 22,
  },
  sheetSubtitle: {
    fontFamily: Fonts.sansRegular,
    fontSize: 13,
    marginTop: 2,
  },
  sheetCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 20,
  },
  themeSwatch: {
    width: 54,
    height: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeRowName: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 15,
  },
  themeRowDesc: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12.5,
    marginTop: 2,
    lineHeight: 17,
  },
  activePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  activePillText: {
    fontFamily: Fonts.sansBold,
    fontSize: 10,
    color: '#FFFFFF',
  },
});
