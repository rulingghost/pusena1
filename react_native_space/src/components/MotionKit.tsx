import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Path } from 'react-native-svg';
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
 * Splits container-level flex/sizing/margin properties from visual/inner-layout
 * properties so animated wrapper Views properly participate in parent row/grid
 * flex layouts without collapsing widths or stretching inner Pressables vertically.
 */
function splitWrapperStyle(style?: StyleProp<ViewStyle>): {
  outerStyle: ViewStyle;
  innerStyle: ViewStyle;
} {
  const flat = (StyleSheet.flatten(style) || {}) as ViewStyle;
  const outerStyle: ViewStyle = {};
  const innerStyle: ViewStyle = { ...flat };

  const hoistKeys: Array<keyof ViewStyle> = [
    'flex',
    'flexGrow',
    'flexShrink',
    'flexBasis',
    'width',
    'minWidth',
    'maxWidth',
    'height',
    'minHeight',
    'maxHeight',
    'alignSelf',
    'margin',
    'marginTop',
    'marginBottom',
    'marginLeft',
    'marginRight',
    'marginHorizontal',
    'marginVertical',
    'marginStart',
    'marginEnd',
    'position',
    'top',
    'bottom',
    'left',
    'right',
    'zIndex',
  ];

  for (const key of hoistKeys) {
    if (flat[key] !== undefined) {
      (outerStyle as any)[key] = flat[key];
      delete (innerStyle as any)[key];
    }
  }

  // If the caller specified explicit width/height/flex on the outer card,
  // allow the inner Pressable to fill it cleanly without distorting row children.
  if (flat.flex !== undefined && flat.height !== undefined) {
    innerStyle.flex = 1;
  }

  return { outerStyle, innerStyle };
}

/**
 * Staggered silky entrance wrapper (Fade + Gentle Slide Up + Subtle Scale).
 */
export function RevealView({
  children,
  delay = 0,
  yOffset = 14,
  duration = 380,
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
  const scale = useRef(new Animated.Value(0.985)).current;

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
          tension: 74,
          friction: 12,
          useNativeDriver: true,
        }),
        Animated.spring(scale, {
          toValue: 1,
          tension: 80,
          friction: 12,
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
  amplitude = 4,
  duration = 3800,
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
    outputRange: [1, 1.012],
  });

  return (
    <Animated.View style={[style, { transform: [{ translateY }, { scale }] }]}>
      {children}
    </Animated.View>
  );
}

/**
 * Tactile 3D spring button with subtle lip depression & haptic feedback.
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
      Animated.spring(scale, { toValue: 0.968, speed: 44, bounciness: 3, useNativeDriver: true }),
      Animated.timing(pressY, { toValue: 2, duration: 65, useNativeDriver: true }),
    ]).start();
  };

  const handlePressOut = () => {
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, speed: 24, bounciness: 8, useNativeDriver: true }),
      Animated.spring(pressY, { toValue: 0, speed: 28, bounciness: 7, useNativeDriver: true }),
    ]).start();
  };

  const handlePress = () => {
    if (disabled || loading) return;
    triggerHaptic(haptic);
    onPress?.();
  };

  const has3DLip = variant === 'primary' || variant === 'secondary' || variant === 'soft';

  return (
    <Animated.View style={[style, { transform: [{ scale }, { translateY: pressY }] }]}>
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
            borderWidth: variant === 'secondary' ? 1 : 0,
            borderBottomWidth: has3DLip ? (variant === 'primary' ? 3.5 : 2.5) : 0,
            borderBottomColor: bottomLip,
            opacity: disabled ? 0.56 : 1,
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
            {icon ? <Ionicons name={icon} size={17} color={textColor} /> : null}
            {title ? <Text style={[styles.btnText, { color: textColor }]}>{title}</Text> : null}
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

/**
 * Tactile spring card with proper flex/margin hoisting so horizontal row cards
 * (`flex: 1, flexDirection: 'row'`) never collapse or stretch vertically.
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
  const { outerStyle, innerStyle } = splitWrapperStyle(style);

  const onPressIn = () => {
    if (!onPress) return;
    Animated.spring(scale, { toValue: 0.974, speed: 42, bounciness: 3, useNativeDriver: true }).start();
  };

  const onPressOut = () => {
    if (!onPress) return;
    Animated.spring(scale, { toValue: 1, speed: 24, bounciness: 9, useNativeDriver: true }).start();
  };

  const handlePress = () => {
    if (!onPress) return;
    triggerHaptic(haptic);
    onPress();
  };

  const content = onPress ? (
    <Animated.View style={[delay > 0 ? undefined : outerStyle, { transform: [{ scale }] }]}>
      <Pressable onPress={handlePress} onPressIn={onPressIn} onPressOut={onPressOut} style={innerStyle}>
        {children}
      </Pressable>
    </Animated.View>
  ) : (
    <View style={[delay > 0 ? undefined : outerStyle, innerStyle]}>{children}</View>
  );

  if (delay > 0) {
    return (
      <RevealView delay={delay} style={outerStyle}>
        {content}
      </RevealView>
    );
  }
  return content;
}

const BURST_PETALS = [
  { angle: -88, dist: 86, kind: 'petal', color: '#DC8599', size: 14 },
  { angle: -56, dist: 102, kind: 'dot', color: '#D8B46E', size: 8 },
  { angle: -22, dist: 94, kind: 'petal', color: '#7EA592', size: 13 },
  { angle: 12, dist: 96, kind: 'dot', color: '#E8A592', size: 9 },
  { angle: 44, dist: 84, kind: 'petal', color: '#DC8599', size: 12 },
  { angle: 118, dist: 82, kind: 'dot', color: '#D8B46E', size: 8 },
  { angle: 152, dist: 96, kind: 'petal', color: '#7EA592', size: 14 },
  { angle: -135, dist: 92, kind: 'petal', color: '#E8A592', size: 13 },
  { angle: -162, dist: 88, kind: 'dot', color: '#DC8599', size: 7 },
] as const;

/**
 * Refined organic SVG petal & warm gold dot celebration burst (zero emojis).
 */
export function CelebrationBurst({ triggerKey }: { triggerKey: number }) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (triggerKey <= 0) return;
    triggerHaptic('success');
    anim.setValue(0);
    Animated.timing(anim, {
      toValue: 1,
      duration: 860,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [triggerKey, anim]);

  if (triggerKey <= 0) return null;

  return (
    <View style={styles.burstOverlay} pointerEvents="none">
      {BURST_PETALS.map((item, idx) => {
        const rad = (item.angle * Math.PI) / 180;
        const tx = Math.cos(rad) * item.dist;
        const ty = Math.sin(rad) * item.dist - 20;
        const translateX = anim.interpolate({ inputRange: [0, 1], outputRange: [0, tx] });
        const translateY = anim.interpolate({
          inputRange: [0, 0.52, 1],
          outputRange: [0, ty, ty + 42],
        });
        const rotate = anim.interpolate({
          inputRange: [0, 1],
          outputRange: ['0deg', idx % 2 === 0 ? '140deg' : '-120deg'],
        });
        const scale = anim.interpolate({
          inputRange: [0, 0.25, 0.72, 1],
          outputRange: [0.25, 1.15, 0.95, 0.25],
        });
        const opacity = anim.interpolate({
          inputRange: [0, 0.14, 0.74, 1],
          outputRange: [0, 0.95, 0.85, 0],
        });

        return (
          <Animated.View
            key={idx}
            style={[
              styles.burstItem,
              {
                opacity,
                transform: [{ translateX }, { translateY }, { rotate }, { scale }],
              },
            ]}
          >
            <Svg width={item.size} height={item.size} viewBox="0 0 24 24">
              {item.kind === 'petal' ? (
                <Path
                  d="M12 2C16 5.4 19 10 17.8 15C16.8 19 13.6 21.4 12 22C10.4 21.4 7.2 19 6.2 15C5 10 8 5.4 12 2Z"
                  fill={item.color}
                />
              ) : (
                <Circle cx="12" cy="12" r="8" fill={item.color} />
              )}
            </Svg>
          </Animated.View>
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
  const sheetY = useRef(new Animated.Value(380)).current;

  useEffect(() => {
    if (visible) {
      backdrop.setValue(0);
      sheetY.setValue(380);
      Animated.parallel([
        Animated.timing(backdrop, {
          toValue: 1,
          duration: 240,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.spring(sheetY, {
          toValue: 0,
          tension: 66,
          friction: 12,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, backdrop, sheetY]);

  const handleClose = () => {
    triggerHaptic('selection');
    Animated.parallel([
      Animated.timing(backdrop, { toValue: 0, duration: 170, useNativeDriver: true }),
      Animated.timing(sheetY, { toValue: 360, duration: 190, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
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
              backgroundColor: colors.cardElevated,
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
 * Painted living theme chooser modal showing actual 9:16 watercolor world previews.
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
      title="Canlı temalar"
      subtitle="Arka planda hareket eden suluboya atmosferini seç"
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ gap: 11, paddingBottom: 16 }}
        style={{ maxHeight: 430 }}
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
                  backgroundColor: colors.card,
                  borderColor: active ? theme.primary : colors.border,
                  borderWidth: active ? 2 : 1,
                },
              ]}
            >
              <View style={styles.themeThumbWrap}>
                <Image source={theme.backgroundImage} style={styles.themeThumbImg} resizeMode="cover" />
                <LinearGradient
                  colors={['transparent', 'rgba(20,16,18,0.28)']}
                  style={StyleSheet.absoluteFill}
                />
                <View style={[styles.themeIconDot, { backgroundColor: 'rgba(255,255,255,0.88)' }]}>
                  <Ionicons name={theme.iconName} size={15} color={theme.primary} />
                </View>
              </View>

              <View style={{ flex: 1, marginLeft: 14 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                  <Text style={[styles.themeRowName, { color: colors.text }]}>{theme.name}</Text>
                  {active && (
                    <View style={[styles.activePill, { backgroundColor: theme.primary }]}>
                      <Text style={styles.activePillText}>Seçili</Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.themeRowDesc, { color: colors.textSecondary }]}>
                  {theme.tagline}
                </Text>
              </View>
              <Ionicons
                name={active ? 'checkmark-circle' : 'ellipse-outline'}
                size={21}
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
    minHeight: 52,
    borderRadius: 16,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryShadow: {
    shadowColor: '#2B161C',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  btnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnText: {
    fontFamily: Fonts.sansBold,
    fontSize: 14.5,
    letterSpacing: 0.1,
  },
  burstOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 99,
  },
  burstItem: {
    position: 'absolute',
  },
  sheetRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheetBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(18, 12, 20, 0.44)',
  },
  sheetCard: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 26,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: -5 },
    elevation: 16,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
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
    padding: 10,
    borderRadius: 18,
  },
  themeThumbWrap: {
    width: 52,
    height: 64,
    borderRadius: 13,
    overflow: 'hidden',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeThumbImg: {
    width: '100%',
    height: '100%',
  },
  themeIconDot: {
    position: 'absolute',
    bottom: 5,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeRowName: {
    fontFamily: Fonts.sansBold,
    fontSize: 14.5,
  },
  themeRowDesc: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12,
    marginTop: 2,
    lineHeight: 16,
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
