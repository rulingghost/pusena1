import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import { CLAY_PORCELAIN_BG, getEmbossedPillButton } from '@/src/theme/embossed';
import { triggerHaptic } from '@/src/components/MotionKit';

/**
 * Tactile 3D claymorphic Breathing Lotus Orb:
 * Concentric embossed porcelain halo rings + slowly rotating & expanding 3D lotus
 * sculpture synced to inhale / hold / exhale + frosted raised countdown medallion.
 */
export function BreathingLotusVisual({
  phase,
  durationMs = 4000,
  label,
  countdown,
  subHint,
  stepProgress = 0,
}: {
  phase: 'inhale' | 'hold' | 'exhale' | 'idle';
  durationMs?: number;
  label: string;
  countdown?: number | null;
  subHint?: string;
  stepProgress?: number;
}) {
  const { colors, isDark } = useTheme();
  const scale = useRef(new Animated.Value(0.84)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0.24)).current;
  const ripple = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (phase === 'idle') {
      Animated.parallel([
        Animated.spring(scale, { toValue: 0.88, tension: 46, friction: 9, useNativeDriver: true }),
        Animated.timing(glow, { toValue: 0.22, duration: 420, useNativeDriver: true }),
      ]).start();
      ripple.setValue(0);
      return;
    }

    if (phase === 'inhale') {
      ripple.setValue(0);
      Animated.parallel([
        Animated.timing(scale, {
          toValue: 1.08,
          duration: durationMs,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(spin, {
          toValue: 1,
          duration: durationMs,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(glow, {
          toValue: 0.65,
          duration: durationMs,
          useNativeDriver: true,
        }),
        Animated.timing(ripple, {
          toValue: 1,
          duration: durationMs,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    } else if (phase === 'exhale') {
      Animated.parallel([
        Animated.timing(scale, {
          toValue: 0.79,
          duration: durationMs,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(spin, {
          toValue: 0,
          duration: durationMs,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(glow, {
          toValue: 0.2,
          duration: durationMs,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.sequence([
        Animated.timing(glow, { toValue: 0.56, duration: 700, useNativeDriver: true }),
        Animated.timing(glow, { toValue: 0.42, duration: 700, useNativeDriver: true }),
      ]).start();
    }
  }, [durationMs, glow, phase, ripple, scale, spin]);

  const orbRotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '28deg'] });
  const rippleScale = ripple.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.32] });
  const rippleOpacity = ripple.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 0.36, 0] });

  const ringRadius = 56;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const clampedProg = Math.max(0, Math.min(1, stepProgress));
  const strokeDashoffset = ringCircumference * (1 - clampedProg);

  const phaseAccent =
    phase === 'inhale'
      ? colors.floTeal
      : phase === 'hold'
        ? colors.accent
        : colors.primary;

  return (
    <View style={styles.lotusWrap}>
      {/* Expanding calm ripple */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.lotusRipple,
          {
            borderColor: phaseAccent,
            opacity: rippleOpacity,
            transform: [{ scale: rippleScale }],
          },
        ]}
      />

      {/* Luminous ambient aura */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.lotusAura,
          {
            backgroundColor: phaseAccent,
            opacity: glow,
            transform: [{ scale }],
          },
        ]}
      />

      {/* Outer embossed 3D porcelain disc */}
      <Animated.View
        style={[
          styles.lotusOuterDisc,
          {
            backgroundColor: colors.cardElevated,
            borderTopColor: isDark ? 'rgba(255,255,255,0.2)' : '#FFFFFF',
            borderBottomColor: isDark ? colors.background : colors.border,
            transform: [{ scale }, { rotate: orbRotate }],
          },
        ]}
      >
        <Image
          source={AppImages.clayLotusOrb}
          style={styles.lotusClayImg}
          resizeMode="contain"
        />
      </Animated.View>

      {/* Raised frosted center countdown medallion with SVG precision progress arc */}
      <View style={styles.centeredLayer} pointerEvents="none">
        <View
          style={[
            styles.centerMedallion,
            {
              backgroundColor: colors.cardElevated,
              borderTopColor: isDark ? 'rgba(255,255,255,0.24)' : '#FFFFFF',
              borderBottomColor: isDark ? colors.background : colors.border,
            },
          ]}
        >
          <Svg width={128} height={128} viewBox="0 0 128 128" style={StyleSheet.absoluteFill}>
            <Circle
              cx="64"
              cy="64"
              r={ringRadius}
              stroke={isDark ? 'rgba(255,255,255,0.12)' : 'rgba(140,120,130,0.14)'}
              strokeWidth={4}
              fill="none"
            />
            {phase !== 'idle' && (
              <Circle
                cx="64"
                cy="64"
                r={ringRadius}
                stroke={phaseAccent}
                strokeWidth={4.5}
                strokeLinecap="round"
                strokeDasharray={`${ringCircumference} ${ringCircumference}`}
                strokeDashoffset={strokeDashoffset}
                transform="rotate(-90 64 64)"
                fill="none"
              />
            )}
          </Svg>

          <View style={styles.lotusCenter}>
            {countdown != null && phase !== 'idle' ? (
              <Text style={[styles.lotusCount, { color: colors.text }]}>{countdown}</Text>
            ) : (
              <Ionicons name="leaf-outline" size={24} color={colors.primary} style={{ marginBottom: 2 }} />
            )}
            <Text style={[styles.lotusLabel, { color: phaseAccent }]} numberOfLines={1}>
              {label}
            </Text>
            {subHint ? (
              <Text style={[styles.lotusSubHint, { color: colors.textMuted }]} numberOfLines={1}>
                {subHint}
              </Text>
            ) : null}
          </View>
        </View>
      </View>
    </View>
  );
}

/**
 * Tactile 3D embossed circular dome button with specular rim, deep bevel lip,
 * and concentric ripple for Kick Counter, Contraction Timer & Kegel.
 */
export function PulseRippleButton({
  label,
  sublabel,
  icon = 'heart-outline',
  active = false,
  color,
  size = 186,
  onPress,
}: {
  label: string;
  sublabel?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  active?: boolean;
  color?: string;
  size?: number;
  onPress: () => void;
}) {
  const { colors, isDark } = useTheme();
  const tone = color ?? colors.primary;
  const lip = color === colors.floTeal ? '#2D5F53' : colors.primaryDark;
  const ripple = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!active) {
      ripple.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(ripple, {
        toValue: 1,
        duration: 1850,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [active, ripple]);

  const handlePress = () => {
    triggerHaptic('medium');
    ripple.setValue(0);
    Animated.parallel([
      Animated.sequence([
        Animated.spring(scale, { toValue: 0.92, speed: 50, useNativeDriver: true }),
        Animated.spring(scale, { toValue: 1, speed: 24, bounciness: 10, useNativeDriver: true }),
      ]),
      Animated.timing(ripple, {
        toValue: 1,
        duration: 720,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
    onPress();
  };

  const ringScale = ripple.interpolate({ inputRange: [0, 1], outputRange: [1, 1.44] });
  const ringOpacity = ripple.interpolate({ inputRange: [0, 1], outputRange: [0.46, 0] });

  return (
    <View style={[styles.rippleWrap, { width: size + 56, height: size + 56 }]}>
      {/* Recessed porcelain base groove */}
      <View
        pointerEvents="none"
        style={[
          styles.rippleBaseRing,
          {
            width: size + 18,
            height: size + 18,
            borderRadius: (size + 18) / 2,
            backgroundColor: isDark ? '#181216' : '#EFE6DE',
            borderTopColor: isDark ? '#0A0708' : '#D5C6B8',
            borderBottomColor: isDark ? 'rgba(255,255,255,0.08)' : '#FFFFFF',
          },
        ]}
      />
      <Animated.View
        pointerEvents="none"
        style={[
          styles.rippleRing,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            borderColor: tone,
            opacity: ringOpacity,
            transform: [{ scale: ringScale }],
          },
        ]}
      />
      <Animated.View style={{ transform: [{ scale }] }}>
        <Pressable
          onPress={handlePress}
          style={[
            styles.rippleBtn,
            getEmbossedPillButton(tone, lip, isDark),
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              borderBottomWidth: 6,
            },
          ]}
        >
          <Ionicons name={icon} size={32} color="#FFFFFF" />
          <Text style={styles.rippleLabel}>{label}</Text>
          {sublabel ? <Text style={styles.rippleSub}>{sublabel}</Text> : null}
        </Pressable>
      </Animated.View>
    </View>
  );
}

/**
 * Animated organic audio waveform for audio cues.
 */
export function AudioWaveVisual({ playing, color }: { playing: boolean; color?: string }) {
  const { colors } = useTheme();
  const barColor = color ?? colors.primary;
  const vals = useRef(
    [0.35, 0.7, 0.5, 0.9, 0.4, 0.8, 0.55, 0.72, 0.38].map((v) => new Animated.Value(v)),
  ).current;

  useEffect(() => {
    if (!playing) {
      vals.forEach((v, i) => {
        Animated.timing(v, {
          toValue: i % 2 === 0 ? 0.28 : 0.42,
          duration: 300,
          useNativeDriver: true,
        }).start();
      });
      return;
    }

    const loops = vals.map((v, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(v, {
            toValue: 0.95 - (i % 3) * 0.14,
            duration: 420 + i * 75,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(v, {
            toValue: 0.24 + (i % 2) * 0.12,
            duration: 460 + (8 - i) * 65,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ]),
      ),
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [playing, vals]);

  return (
    <View style={styles.waveRow}>
      {vals.map((v, i) => (
        <Animated.View
          key={i}
          style={[
            styles.waveBar,
            {
              backgroundColor: barColor,
              transform: [{ scaleY: v }],
            },
          ]}
        />
      ))}
    </View>
  );
}

/**
 * Tactile 3D ceramic water droplet medallion with live SVG hydration progress ring.
 * Replaces flat 2D trapezoid/rect water glass.
 */
export function AnimatedWaterGlass({
  liters,
  goal = 2.25,
  size = 52,
}: {
  liters: number;
  goal?: number;
  size?: number;
}) {
  const { colors, isDark } = useTheme();
  const ratio = Math.max(0.05, Math.min(1, liters / Math.max(0.5, goal)));
  const r = size / 2 - 4;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - ratio);

  return (
    <View
      style={[
        styles.waterMedallion,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colors.cardElevated,
          borderTopColor: isDark ? 'rgba(255,255,255,0.22)' : '#FFFFFF',
          borderBottomColor: isDark ? colors.background : colors.border,
        },
      ]}
    >
      <Image
        source={AppImages.clayWaterDroplet}
        style={{
          width: size - 10,
          height: size - 10,
          borderRadius: (size - 10) / 2,
        }}
        resizeMode="contain"
      />
      <Svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        style={StyleSheet.absoluteFill}
      >
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.floTeal + '26'}
          strokeWidth={3.2}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.floTeal}
          strokeWidth={3.2}
          strokeLinecap="round"
          strokeDasharray={`${circ} ${circ}`}
          strokeDashoffset={dashOffset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          fill="none"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  lotusWrap: {
    width: 266,
    height: 266,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginVertical: 10,
  },
  centeredLayer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lotusRipple: {
    position: 'absolute',
    width: 224,
    height: 224,
    borderRadius: 112,
    borderWidth: 2.5,
  },
  lotusAura: {
    position: 'absolute',
    width: 218,
    height: 218,
    borderRadius: 109,
  },
  lotusOuterDisc: {
    width: 222,
    height: 222,
    borderRadius: 111,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: 2,
    borderBottomWidth: 5,
    shadowColor: '#8C7062',
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 7,
  },
  lotusClayImg: {
    width: 236,
    height: 236,
  },
  centerMedallion: {
    width: 128,
    height: 128,
    borderRadius: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: 1.8,
    borderBottomWidth: 4,
    shadowColor: '#6D544A',
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 6,
  },
  lotusCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  lotusCount: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 38,
    lineHeight: 42,
    includeFontPadding: false,
  },
  lotusLabel: {
    fontFamily: Fonts.sansBold,
    fontSize: 12.5,
    letterSpacing: 0.4,
    marginTop: 1,
    includeFontPadding: false,
  },
  lotusSubHint: {
    fontFamily: Fonts.sansMedium,
    fontSize: 10,
    marginTop: 2,
    includeFontPadding: false,
  },
  rippleWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  rippleBaseRing: {
    position: 'absolute',
    borderTopWidth: 2.5,
    borderBottomWidth: 1.5,
  },
  rippleRing: {
    position: 'absolute',
    borderWidth: 2.5,
  },
  rippleBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  rippleLabel: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 18,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  rippleSub: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
    color: 'rgba(255,255,255,0.9)',
    textAlign: 'center',
  },
  waveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    height: 36,
    marginVertical: 10,
  },
  waveBar: {
    width: 4.5,
    height: 32,
    borderRadius: 3,
  },
  waterMedallion: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderTopWidth: 1.4,
    borderBottomWidth: 3,
    shadowColor: '#8C7062',
    shadowOpacity: 0.14,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
});
