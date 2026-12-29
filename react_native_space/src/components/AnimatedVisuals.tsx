import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Path, Rect } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { triggerHaptic } from '@/src/components/MotionKit';

/**
 * Apple Watch Mindfulness / Calm caliber 12-petal luminous lotus mandala
 * with counter-rotating translucent petals, expanding concentric halos,
 * and a precision SVG step-progress ring synced to breathing phases.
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
  const scale = useRef(new Animated.Value(0.76)).current;
  const outerRot = useRef(new Animated.Value(0)).current;
  const innerRot = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0.26)).current;
  const ripple = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (phase === 'idle') {
      Animated.parallel([
        Animated.spring(scale, { toValue: 0.78, tension: 46, friction: 9, useNativeDriver: true }),
        Animated.timing(glow, { toValue: 0.24, duration: 420, useNativeDriver: true }),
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
        Animated.timing(outerRot, {
          toValue: 1,
          duration: durationMs,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(innerRot, {
          toValue: 1,
          duration: durationMs,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(glow, {
          toValue: 0.72,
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
          toValue: 0.72,
          duration: durationMs,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(outerRot, {
          toValue: 0,
          duration: durationMs,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(innerRot, {
          toValue: 0,
          duration: durationMs,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(glow, {
          toValue: 0.22,
          duration: durationMs,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.sequence([
        Animated.timing(glow, { toValue: 0.64, duration: 700, useNativeDriver: true }),
        Animated.timing(glow, { toValue: 0.48, duration: 700, useNativeDriver: true }),
      ]).start();
    }
  }, [durationMs, glow, innerRot, outerRot, phase, ripple, scale]);

  const outerSpin = outerRot.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '34deg'] });
  const innerSpin = innerRot.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-26deg'] });
  const rippleScale = ripple.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1.38] });
  const rippleOpacity = ripple.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 0.34, 0] });

  const outerPetals = [0, 60, 120, 180, 240, 300];
  const innerPetals = [30, 90, 150, 210, 270, 330];

  const ringRadius = 62;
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
      {/* Concentric expanding calm ripple */}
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

      {/* Outer 6-petal halo rotating clockwise */}
      <Animated.View style={[StyleSheet.absoluteFill, styles.centeredLayer, { transform: [{ scale }, { rotate: outerSpin }] }]}>
        <Svg width={246} height={246} viewBox="0 0 246 246">
          {outerPetals.map((deg) => (
            <Path
              key={deg}
              d="M123 123 C 92 86, 92 38, 123 14 C 154 38, 154 86, 123 123 Z"
              fill={colors.primary}
              fillOpacity={isDark ? 0.30 : 0.22}
              transform={`rotate(${deg} 123 123)`}
            />
          ))}
        </Svg>
      </Animated.View>

      {/* Inner 6-petal layer counter-rotating */}
      <Animated.View style={[StyleSheet.absoluteFill, styles.centeredLayer, { transform: [{ scale }, { rotate: innerSpin }] }]}>
        <Svg width={246} height={246} viewBox="0 0 246 246">
          {innerPetals.map((deg) => (
            <Path
              key={deg}
              d="M123 123 C 98 92, 98 50, 123 28 C 148 50, 148 92, 123 123 Z"
              fill={colors.floTeal}
              fillOpacity={isDark ? 0.30 : 0.21}
              transform={`rotate(${deg} 123 123)`}
            />
          ))}
        </Svg>
      </Animated.View>

      {/* Fixed frosted center orb + precision circular countdown ring */}
      <View style={styles.centeredLayer} pointerEvents="none">
        <Svg width={148} height={148} viewBox="0 0 148 148">
          <Circle
            cx="74"
            cy="74"
            r={ringRadius}
            fill={isDark ? 'rgba(26, 20, 28, 0.92)' : 'rgba(255, 255, 255, 0.94)'}
          />
          <Circle
            cx="74"
            cy="74"
            r={ringRadius}
            stroke={isDark ? 'rgba(255,255,255,0.12)' : 'rgba(140,120,130,0.16)'}
            strokeWidth={3.5}
            fill="none"
          />
          {phase !== 'idle' && (
            <Circle
              cx="74"
              cy="74"
              r={ringRadius}
              stroke={phaseAccent}
              strokeWidth={4}
              strokeLinecap="round"
              strokeDasharray={`${ringCircumference} ${ringCircumference}`}
              strokeDashoffset={strokeDashoffset}
              transform="rotate(-90 74 74)"
              fill="none"
            />
          )}
        </Svg>

        <View style={styles.lotusCenter}>
          {countdown != null && phase !== 'idle' ? (
            <Text style={[styles.lotusCount, { color: colors.text }]}>{countdown}</Text>
          ) : (
            <Ionicons name="leaf-outline" size={26} color={colors.primary} style={{ marginBottom: 4 }} />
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
  );
}

/**
 * Tactile concentric watercolor ripple button for Kick Counter, Contraction Timer & Kegel.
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
  const { colors } = useTheme();
  const tone = color ?? colors.primary;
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
        duration: 1900,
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

  const ringScale = ripple.interpolate({ inputRange: [0, 1], outputRange: [1, 1.48] });
  const ringOpacity = ripple.interpolate({ inputRange: [0, 1], outputRange: [0.46, 0] });

  return (
    <View style={[styles.rippleWrap, { width: size + 56, height: size + 56 }]}>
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
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: tone,
              shadowColor: tone,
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
 * Animated organic audio waveform for Sleep Sounds player.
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
 * Hand-drawn SVG water tumbler with smoothly rising fill level (0..goal).
 */
export function AnimatedWaterGlass({
  liters,
  goal = 2.25,
  size = 44,
}: {
  liters: number;
  goal?: number;
  size?: number;
}) {
  const { colors } = useTheme();
  const ratio = Math.max(0.06, Math.min(1, liters / Math.max(0.5, goal)));
  const fillHeight = Math.round(ratio * 34);
  const fillY = 40 - fillHeight;

  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <ClipPath id="glassClip">
          <Path d="M12 8 H36 L33 40 C32.8 41.8 31.4 43 29.5 43 H18.5 C16.6 43 15.2 41.8 15 40 Z" />
        </ClipPath>
      </Defs>
      <Path
        d="M12 8 H36 L33 40 C32.8 41.8 31.4 43 29.5 43 H18.5 C16.6 43 15.2 41.8 15 40 Z"
        fill={colors.floTealLight}
        stroke={colors.floTeal}
        strokeWidth={1.8}
      />
      <Rect
        x="10"
        y={fillY}
        width="28"
        height={fillHeight + 8}
        fill={colors.floTeal}
        fillOpacity={0.76}
        clipPath="url(#glassClip)"
      />
      <Path
        d={`M10 ${fillY} Q18 ${fillY - 2.5} 24 ${fillY} T38 ${fillY}`}
        stroke="#FFFFFF"
        strokeWidth={1.4}
        strokeOpacity={0.65}
        fill="none"
        clipPath="url(#glassClip)"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  lotusWrap: {
    width: 262,
    height: 262,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginVertical: 10,
  },
  centeredLayer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  lotusRipple: {
    position: 'absolute',
    width: 196,
    height: 196,
    borderRadius: 98,
    borderWidth: 2,
  },
  lotusAura: {
    position: 'absolute',
    width: 184,
    height: 184,
    borderRadius: 92,
  },
  lotusCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  lotusCount: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 40,
    lineHeight: 44,
    includeFontPadding: false,
  },
  lotusLabel: {
    fontFamily: Fonts.sansBold,
    fontSize: 13.5,
    letterSpacing: 0.4,
    marginTop: 2,
    includeFontPadding: false,
  },
  lotusSubHint: {
    fontFamily: Fonts.sansMedium,
    fontSize: 10.5,
    marginTop: 2,
    includeFontPadding: false,
  },
  rippleWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  rippleRing: {
    position: 'absolute',
    borderWidth: 2.5,
  },
  rippleBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    shadowOpacity: 0.24,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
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
    color: 'rgba(255,255,255,0.88)',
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
});
