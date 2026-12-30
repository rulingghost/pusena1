import React, { useEffect, useRef, useState } from 'react';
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
import { LIVING_THEMES, LIVING_THEME_LIST, type LivingThemeId } from '@/src/theme/livingThemes';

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
            borderTopWidth: has3DLip ? 1.5 : 0,
            borderTopColor:
              variant === 'primary'
                ? 'rgba(255,255,255,0.42)'
                : isDark
                  ? 'rgba(255,255,255,0.18)'
                  : '#FFFFFF',
            borderLeftWidth: has3DLip ? 1 : 0,
            borderRightWidth: has3DLip ? 1 : 0,
            borderLeftColor:
              variant === 'primary'
                ? 'rgba(255,255,255,0.16)'
                : isDark
                  ? 'rgba(255,255,255,0.08)'
                  : '#F6EFE8',
            borderRightColor:
              variant === 'primary'
                ? 'rgba(0,0,0,0.06)'
                : isDark
                  ? 'rgba(0,0,0,0.22)'
                  : '#ECE0D4',
            borderBottomWidth: has3DLip ? (variant === 'primary' ? 4.5 : 3.5) : 0,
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
 * Tactile spring card with proper flex/margin hoisting and subtle 3D embossed bevel
 * so horizontal row cards (`flex: 1, flexDirection: 'row'`) never collapse or stretch vertically.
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
  const { isDark } = useTheme();
  const scale = useRef(new Animated.Value(1)).current;
  const { outerStyle, innerStyle } = splitWrapperStyle(style);

  const embossedCardDepth: ViewStyle = {
    borderTopWidth: innerStyle.borderTopWidth ?? 1.5,
    borderTopColor: innerStyle.borderTopColor ?? (isDark ? 'rgba(255,255,255,0.14)' : '#FFFFFF'),
    borderBottomWidth: innerStyle.borderBottomWidth ?? 3.5,
    borderBottomColor: innerStyle.borderBottomColor ?? (isDark ? '#0B080A' : '#DED0C3'),
    shadowColor: isDark ? '#000000' : '#8C7062',
    shadowOpacity: isDark ? 0.3 : 0.11,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 4,
  };

  const mergedInner = { ...embossedCardDepth, ...innerStyle };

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
      <Pressable onPress={handlePress} onPressIn={onPressIn} onPressOut={onPressOut} style={mergedInner}>
        {children}
      </Pressable>
    </Animated.View>
  ) : (
    <View style={[delay > 0 ? undefined : outerStyle, mergedInner]}>{children}</View>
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
 * Bespoke atmospheric theme-switch transition — plays a unique subtle visual
 * wash tailored to each of the 5 living worlds, and never repeats when tapping
 * the already active theme.
 */
export function ThemeTransitionEffect({
  themeId,
  triggerKey,
}: {
  themeId: LivingThemeId | null;
  triggerKey: number;
}) {
  const anim = useRef(new Animated.Value(0)).current;
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!triggerKey || !themeId) return;
    setVisible(true);
    anim.setValue(0);
    Animated.timing(anim, {
      toValue: 1,
      duration: 760,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(() => setVisible(false));
  }, [triggerKey, themeId, anim]);

  if (!visible || !themeId) return null;

  const theme = LIVING_THEMES[themeId] ?? LIVING_THEMES.sakura;
  const fade = anim.interpolate({
    inputRange: [0, 0.25, 0.75, 1],
    outputRange: [0, 0.92, 0.72, 0],
  });

  if (themeId === 'sakura') {
    // Diagonal drifting kiraz yaprakları (petals) from top-right
    const tx = anim.interpolate({ inputRange: [0, 1], outputRange: [70, -70] });
    const ty = anim.interpolate({ inputRange: [0, 1], outputRange: [-50, 140] });
    const spin = anim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '42deg'] });
    return (
      <Animated.View pointerEvents="none" style={[styles.themeFxOverlay, { opacity: fade }]}>
        <Animated.View style={[styles.themeFxWash, { transform: [{ translateX: tx }, { translateY: ty }] }]}>
          <LinearGradient
            colors={['rgba(231,151,168,0.32)', 'rgba(242,186,198,0.14)', 'transparent']}
            start={{ x: 1, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
        {[
          { left: '14%' as const, top: '12%' as const, size: 22, color: '#E797A8' },
          { left: '68%' as const, top: '8%' as const, size: 26, color: '#D77289' },
          { left: '80%' as const, top: '34%' as const, size: 18, color: '#F2BAC6' },
          { left: '38%' as const, top: '26%' as const, size: 20, color: '#C95A74' },
          { left: '22%' as const, top: '54%' as const, size: 16, color: '#E797A8' },
          { left: '64%' as const, top: '62%' as const, size: 21, color: '#F2BAC6' },
        ].map((p, idx) => (
          <Animated.View
            key={idx}
            style={{
              position: 'absolute',
              left: p.left,
              top: p.top,
              transform: [{ translateX: tx }, { translateY: ty }, { rotate: spin }],
            }}
          >
            <Svg width={p.size} height={p.size} viewBox="0 0 24 24">
              <Path d="M12 2 C18 6, 20 14, 12 22 C4 14, 6 6, 12 2 Z" fill={p.color} fillOpacity={0.78} />
            </Svg>
          </Animated.View>
        ))}
      </Animated.View>
    );
  }

  if (themeId === 'moonlight') {
    // Soft luminous crescent & twinkling starfield shimmer
    const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [0.84, 1.16] });
    const driftY = anim.interpolate({ inputRange: [0, 1], outputRange: [18, -22] });
    return (
      <Animated.View pointerEvents="none" style={[styles.themeFxOverlay, { opacity: fade }]}>
        <Animated.View style={[styles.themeFxOrb, { backgroundColor: theme.dark.primary + '2E', transform: [{ scale }] }]} />
        <LinearGradient
          colors={['rgba(147,167,223,0.28)', 'rgba(223,185,118,0.12)', 'transparent']}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 0.85 }}
          style={StyleSheet.absoluteFill}
        />
        <Animated.View
          style={{
            position: 'absolute',
            top: '14%',
            right: '16%',
            transform: [{ scale }, { translateY: driftY }],
          }}
        >
          <Svg width={44} height={44} viewBox="0 0 24 24">
            <Path
              d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"
              fill="#DFB976"
              fillOpacity={0.85}
            />
          </Svg>
        </Animated.View>
        {[
          { left: '18%' as const, top: '18%' as const, r: 10 },
          { left: '34%' as const, top: '34%' as const, r: 8 },
          { left: '72%' as const, top: '42%' as const, r: 12 },
          { left: '26%' as const, top: '62%' as const, r: 9 },
          { left: '58%' as const, top: '24%' as const, r: 7 },
        ].map((s, idx) => (
          <Animated.View
            key={idx}
            style={{
              position: 'absolute',
              left: s.left,
              top: s.top,
              transform: [{ scale }, { translateY: driftY }],
            }}
          >
            <Svg width={s.r * 2} height={s.r * 2} viewBox="0 0 24 24">
              <Path
                d="M12 2 L14.5 9.5 L22 12 L14.5 14.5 L12 22 L9.5 14.5 L2 12 L9.5 9.5 Z"
                fill="#FFFFFF"
                fillOpacity={0.82}
              />
            </Svg>
          </Animated.View>
        ))}
      </Animated.View>
    );
  }

  if (themeId === 'lavender') {
    // Warm horizontal Anatolian sage breeze with botanical leaves
    const tx = anim.interpolate({ inputRange: [0, 1], outputRange: [-110, 110] });
    const sway = anim.interpolate({ inputRange: [0, 1], outputRange: ['-16deg', '18deg'] });
    return (
      <Animated.View pointerEvents="none" style={[styles.themeFxOverlay, { opacity: fade }]}>
        <Animated.View style={[styles.themeFxWash, { transform: [{ translateX: tx }] }]}>
          <LinearGradient
            colors={['transparent', 'rgba(126,179,150,0.28)', 'rgba(197,169,106,0.20)', 'transparent']}
            start={{ x: 0, y: 0.3 }}
            end={{ x: 1, y: 0.7 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
        {[
          { left: '16%' as const, top: '20%' as const, size: 24, color: '#7EB396' },
          { left: '46%' as const, top: '12%' as const, size: 20, color: '#C5A96A' },
          { left: '72%' as const, top: '38%' as const, size: 26, color: '#619C7C' },
          { left: '28%' as const, top: '52%' as const, size: 22, color: '#9AC9B0' },
        ].map((lf, idx) => (
          <Animated.View
            key={idx}
            style={{
              position: 'absolute',
              left: lf.left,
              top: lf.top,
              transform: [{ translateX: tx }, { rotate: sway }],
            }}
          >
            <Svg width={lf.size} height={lf.size} viewBox="0 0 24 24">
              <Path
                d="M17 8C8 10 5.9 16.17 3.82 21.34l1.89.66.95-2.3c.48.17.98.3 1.34.3C19 20 22 3 22 3c-1 2-8 2.25-13 3.25S2 11.5 2 13.5s1.75 3.75 1.75 3.75C7 8 17 8 17 8Z"
                fill={lf.color}
                fillOpacity={0.75}
              />
            </Svg>
          </Animated.View>
        ))}
      </Animated.View>
    );
  }

  if (themeId === 'sunlit') {
    // Diagonal golden morning sunbeam wash & glowing sun motes
    const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.16] });
    const ty = anim.interpolate({ inputRange: [0, 1], outputRange: [-30, 40] });
    return (
      <Animated.View pointerEvents="none" style={[styles.themeFxOverlay, { opacity: fade }]}>
        <Animated.View style={[styles.themeFxWash, { transform: [{ scale }] }]}>
          <LinearGradient
            colors={['rgba(242,211,153,0.38)', 'rgba(226,138,112,0.16)', 'transparent']}
            start={{ x: 0, y: 0 }}
            end={{ x: 0.9, y: 0.9 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
        {[
          { left: '12%' as const, top: '14%' as const, size: 18 },
          { left: '36%' as const, top: '26%' as const, size: 12 },
          { left: '62%' as const, top: '18%' as const, size: 22 },
          { left: '78%' as const, top: '44%' as const, size: 14 },
          { left: '24%' as const, top: '52%' as const, size: 16 },
        ].map((mote, idx) => (
          <Animated.View
            key={idx}
            style={{
              position: 'absolute',
              left: mote.left,
              top: mote.top,
              transform: [{ scale }, { translateY: ty }],
            }}
          >
            <Svg width={mote.size} height={mote.size} viewBox="0 0 24 24">
              <Circle cx="12" cy="12" r="9" fill="#F2C879" fillOpacity={0.62} />
            </Svg>
          </Animated.View>
        ))}
      </Animated.View>
    );
  }

  // ocean: tranquil coastal tide rising gently with translucent bubbles
  const ty = anim.interpolate({ inputRange: [0, 1], outputRange: [130, -45] });
  const scaleB = anim.interpolate({ inputRange: [0, 1], outputRange: [0.82, 1.12] });
  return (
    <Animated.View pointerEvents="none" style={[styles.themeFxOverlay, { opacity: fade }]}>
      <Animated.View style={[styles.themeFxWash, { transform: [{ translateY: ty }] }]}>
        <LinearGradient
          colors={['transparent', 'rgba(102,181,175,0.24)', 'rgba(79,126,148,0.28)']}
          start={{ x: 0.5, y: 0.1 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      {[
        { left: '16%' as const, bottom: '12%' as const, size: 22 },
        { left: '42%' as const, bottom: '20%' as const, size: 16 },
        { left: '68%' as const, bottom: '14%' as const, size: 26 },
        { left: '78%' as const, bottom: '32%' as const, size: 14 },
        { left: '28%' as const, bottom: '38%' as const, size: 18 },
      ].map((b, idx) => (
        <Animated.View
          key={idx}
          style={{
            position: 'absolute',
            left: b.left,
            bottom: b.bottom,
            transform: [{ translateY: ty }, { scale: scaleB }],
          }}
        >
          <Svg width={b.size} height={b.size} viewBox="0 0 24 24">
            <Circle
              cx="12"
              cy="12"
              r="9"
              fill="#84CECA"
              fillOpacity={0.28}
              stroke="#4F9A96"
              strokeWidth={1.6}
              strokeOpacity={0.65}
            />
          </Svg>
        </Animated.View>
      ))}
    </Animated.View>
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
  const { colors, isDark, themeMode, setThemeMode, livingThemeId, setLivingTheme } = useTheme();

  const pick = (id: LivingThemeId) => {
    if (id === livingThemeId) {
      // Do not replay transition animation when tapping the already active theme
      return;
    }
    triggerHaptic('selection');
    setLivingTheme(id);
    onSelectTheme?.(id);
  };

  return (
    <SmoothModalSheet
      visible={visible}
      onClose={onClose}
      title="Canlı temalar"
      subtitle="Açık/koyu görünüm ve el boyaması atmosferini seç"
    >
      {/* Inline Açık / Koyu / Sistem toggle */}
      <View
        style={{
          flexDirection: 'row',
          backgroundColor: colors.inputBg,
          borderRadius: 14,
          padding: 4,
          gap: 4,
          marginBottom: 14,
          borderWidth: 1,
          borderColor: colors.border,
        }}
      >
        {(
          [
            { mode: 'light', label: 'Açık', icon: 'sunny-outline' },
            { mode: 'dark', label: 'Koyu', icon: 'moon-outline' },
            { mode: 'system', label: 'Sistem', icon: 'phone-portrait-outline' },
          ] as const
        ).map((opt) => {
          const active = themeMode === opt.mode;
          return (
            <Pressable
              key={opt.mode}
              onPress={() => {
                if (themeMode === opt.mode) return;
                triggerHaptic('selection');
                setThemeMode(opt.mode);
              }}
              style={{
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                paddingVertical: 8,
                borderRadius: 10,
                backgroundColor: active ? colors.cardElevated : 'transparent',
                borderWidth: active ? 1 : 0,
                borderColor: active ? colors.border : 'transparent',
              }}
            >
              <Ionicons
                name={opt.icon}
                size={14}
                color={active ? colors.primary : colors.textMuted}
              />
              <Text
                style={{
                  fontFamily: active ? Fonts.sansBold : Fonts.sansMedium,
                  fontSize: 12.5,
                  color: active ? colors.text : colors.textSecondary,
                }}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ gap: 11, paddingBottom: 16 }}
        style={{ maxHeight: 390 }}
      >
        {LIVING_THEME_LIST.map((theme) => {
          const active = livingThemeId === theme.id;
          const palette = isDark ? theme.dark : theme.light;
          const showPearlescent = theme.id === 'moonlight' && !isDark;
          return (
            <Pressable
              key={theme.id}
              onPress={() => pick(theme.id)}
              style={[
                styles.themeRowCard,
                {
                  backgroundColor: palette.cardElevated,
                  borderColor: active ? palette.primary : palette.border,
                  borderWidth: active ? 2 : 1,
                },
              ]}
            >
              <View style={[styles.themeThumbWrap, { backgroundColor: palette.background }]}>
                {showPearlescent ? (
                  <LinearGradient
                    colors={['#E6ECFA', '#F2EFF9', '#DCE5F8']}
                    style={StyleSheet.absoluteFill}
                  />
                ) : (
                  <Image
                    source={theme.backgroundImage}
                    style={[
                      styles.themeThumbImg,
                      {
                        opacity: isDark
                          ? theme.id === 'moonlight'
                            ? 0.92
                            : 0.36
                          : 0.92,
                      },
                    ]}
                    resizeMode="cover"
                  />
                )}
                <LinearGradient
                  colors={['transparent', isDark ? 'rgba(8,10,18,0.52)' : 'rgba(20,16,24,0.22)']}
                  style={StyleSheet.absoluteFill}
                />
                <View style={[styles.themeIconDot, { backgroundColor: palette.cardElevated }]}>
                  <Ionicons name={theme.iconName} size={14} color={palette.primary} />
                </View>
              </View>

              <View style={{ flex: 1, marginLeft: 13 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                  <Text style={[styles.themeRowName, { color: palette.text }]}>{theme.name}</Text>
                  {active && (
                    <View style={[styles.activePill, { backgroundColor: palette.primary }]}>
                      <Text style={styles.activePillText}>Seçili</Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.themeRowDesc, { color: palette.textSecondary }]} numberOfLines={2}>
                  {theme.tagline}
                </Text>
                {/* Theme palette swatch dots */}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6 }}>
                  {[palette.background, palette.cardElevated, palette.primary, palette.accent].map(
                    (sw, sIdx) => (
                      <View
                        key={sIdx}
                        style={{
                          width: 14,
                          height: 14,
                          borderRadius: 7,
                          backgroundColor: sw,
                          borderWidth: 1,
                          borderColor: isDark ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.14)',
                        }}
                      />
                    ),
                  )}
                </View>
              </View>
              <Ionicons
                name={active ? 'checkmark-circle' : 'ellipse-outline'}
                size={21}
                color={active ? palette.primary : palette.textMuted}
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
  themeFxOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 98,
    overflow: 'hidden',
  },
  themeFxWash: {
    position: 'absolute',
    top: -120,
    left: -120,
    right: -120,
    bottom: -120,
  },
  themeFxOrb: {
    position: 'absolute',
    top: -80,
    alignSelf: 'center',
    width: 320,
    height: 320,
    borderRadius: 160,
  },
});
