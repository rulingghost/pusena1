import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Dimensions, Easing, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '@/src/theme/useTheme';
import type { ParticleKind } from '@/src/theme/livingThemes';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

interface ParticleSpec {
  id: number;
  x: number;
  y: number;
  size: number;
  duration: number;
  delay: number;
  sway: number;
  colorIndex: number;
  rotateStart: number;
}

function buildParticles(count: number, seedOffset: number): ParticleSpec[] {
  const list: ParticleSpec[] = [];
  for (let i = 0; i < count; i++) {
    const f1 = Math.sin((i + 1) * 12.9898 + seedOffset * 4.1414) * 43758.5453;
    const r1 = f1 - Math.floor(f1);
    const f2 = Math.sin((i + 1) * 78.233 + seedOffset * 9.31) * 24634.6345;
    const r2 = f2 - Math.floor(f2);
    const f3 = Math.sin((i + 1) * 39.425 + seedOffset * 2.71) * 18493.1234;
    const r3 = f3 - Math.floor(f3);

    list.push({
      id: i,
      x: 16 + r1 * (SCREEN_W - 48),
      y: 30 + r2 * (SCREEN_H * 0.72),
      size: 11 + Math.round(r3 * 13),
      duration: 6200 + Math.round(r1 * 5600),
      delay: Math.round(r2 * 3800),
      sway: 14 + Math.round(r3 * 22),
      colorIndex: i,
      rotateStart: Math.round(r1 * 180),
    });
  }
  return list;
}

function ParticleGlyph({ kind, size, color }: { kind: ParticleKind; size: number; color: string }) {
  if (kind === 'petals') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path
          d="M12 2C15.5 5 19 9.5 18 14.5C17 19 13.5 21.5 12 22C10.5 21.5 7 19 6 14.5C5 9.5 8.5 5 12 2Z"
          fill={color}
          opacity={0.78}
        />
        <Path
          d="M12 4.5C12.8 8.5 12.8 14 12 19.5"
          stroke="#FFFFFF"
          strokeWidth={0.9}
          strokeOpacity={0.45}
          strokeLinecap="round"
        />
      </Svg>
    );
  }

  if (kind === 'stars') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path
          d="M12 1.5L14.2 9.4L22 12L14.2 14.6L12 22.5L9.8 14.6L2 12L9.8 9.4L12 1.5Z"
          fill={color}
          opacity={0.9}
        />
      </Svg>
    );
  }

  if (kind === 'bubbles') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Circle cx="12" cy="12" r="9.5" fill={color} fillOpacity={0.22} stroke={color} strokeWidth={1.3} strokeOpacity={0.62} />
        <Circle cx="9" cy="8.8" r="2.2" fill="#FFFFFF" fillOpacity={0.72} />
      </Svg>
    );
  }

  // fireflies or sunmotes
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="12" r="10" fill={color} fillOpacity={0.24} />
      <Circle cx="12" cy="12" r="5" fill={color} fillOpacity={0.75} />
      <Circle cx="12" cy="12" r="2.2" fill="#FFFFFF" fillOpacity={0.85} />
    </Svg>
  );
}

function AnimatedParticle({
  spec,
  kind,
  color,
}: {
  spec: ParticleSpec;
  kind: ParticleKind;
  color: string;
}) {
  const progress = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    progress.setValue(0);
    pulse.setValue(0);

    if (kind === 'stars') {
      const twinkleLoop = Animated.loop(
        Animated.sequence([
          Animated.delay(spec.delay % 2200),
          Animated.timing(pulse, {
            toValue: 1,
            duration: 1700 + (spec.id % 4) * 450,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(pulse, {
            toValue: 0,
            duration: 1700 + (spec.id % 4) * 450,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ]),
      );
      twinkleLoop.start();
      return () => twinkleLoop.stop();
    }

    const travelLoop = Animated.loop(
      Animated.sequence([
        Animated.delay(spec.delay),
        Animated.timing(progress, {
          toValue: 1,
          duration: spec.duration,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.timing(progress, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    );
    travelLoop.start();
    return () => travelLoop.stop();
  }, [kind, progress, pulse, spec.delay, spec.duration, spec.id]);

  if (kind === 'stars') {
    const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.22, 0.95] });
    const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.68, 1.18] });
    return (
      <Animated.View
        pointerEvents="none"
        style={[
          styles.particle,
          {
            left: spec.x,
            top: spec.y,
            opacity,
            transform: [{ scale }],
          },
        ]}
      >
        <ParticleGlyph kind={kind} size={spec.size} color={color} />
      </Animated.View>
    );
  }

  const isFalling = kind === 'petals';
  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: isFalling ? [-40, SCREEN_H * 0.85] : [SCREEN_H * 0.78, -40],
  });
  const translateX = progress.interpolate({
    inputRange: [0, 0.25, 0.5, 0.75, 1],
    outputRange: [0, spec.sway, -spec.sway * 0.6, spec.sway * 0.7, -spec.sway * 0.4],
  });
  const rotate = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [`${spec.rotateStart}deg`, `${spec.rotateStart + (isFalling ? 220 : 60)}deg`],
  });
  const opacity = progress.interpolate({
    inputRange: [0, 0.14, 0.82, 1],
    outputRange: [0, 0.85, 0.72, 0],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.particle,
        {
          left: spec.x,
          top: 0,
          opacity,
          transform: [{ translateY }, { translateX }, { rotate }],
        },
      ]}
    >
      <ParticleGlyph kind={kind} size={spec.size} color={color} />
    </Animated.View>
  );
}

/**
 * Full-screen Xiaomi-style living animated atmospheric backdrop.
 * Renders soft gradients, gentle breathing aurora clouds, and 60fps native-driver particles.
 */
export function LivingThemeBackdrop({ subtle = false }: { subtle?: boolean }) {
  const { colors, livingTheme, livingThemeId } = useTheme();
  const breath = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breath, {
          toValue: 1,
          duration: 5200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(breath, {
          toValue: 0,
          duration: 5200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [breath]);

  const particles = useMemo(
    () => buildParticles(subtle ? 7 : 11, livingThemeId.length * 13),
    [subtle, livingThemeId],
  );

  const orbAScale = breath.interpolate({ inputRange: [0, 1], outputRange: [1, 1.14] });
  const orbATranslateY = breath.interpolate({ inputRange: [0, 1], outputRange: [0, 16] });
  const orbBScale = breath.interpolate({ inputRange: [0, 1], outputRange: [1.08, 0.94] });
  const orbBTranslateX = breath.interpolate({ inputRange: [0, 1], outputRange: [0, -18] });

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient
        colors={colors.backdropGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Soft ambient aurora atmosphere (never hard geometric circles) */}
      <Animated.View
        style={[
          styles.orbA,
          {
            backgroundColor: colors.orbA,
            opacity: subtle ? 0.55 : 0.9,
            transform: [{ scale: orbAScale }, { translateY: orbATranslateY }],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.orbB,
          {
            backgroundColor: colors.orbB,
            opacity: subtle ? 0.5 : 0.85,
            transform: [{ scale: orbBScale }, { translateX: orbBTranslateX }],
          },
        ]}
      />

      {/* Moonlight crescent accent */}
      {livingTheme.particleKind === 'stars' && !subtle && (
        <Animated.View
          style={[
            styles.moonBadge,
            {
              opacity: breath.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0.85] }),
              transform: [
                {
                  translateY: breath.interpolate({ inputRange: [0, 1], outputRange: [0, -7] }),
                },
              ],
            },
          ]}
        >
          <Svg width={56} height={56} viewBox="0 0 64 64">
            <Path
              d="M36 10C24 12 16 23 18 35C20 47 32 54 44 51C34 50 27 42 26 32C25 22 29 14 36 10Z"
              fill="#F7D994"
              opacity={0.78}
            />
          </Svg>
        </Animated.View>
      )}

      {/* Living Theme Particles */}
      {particles.map((spec) => (
        <AnimatedParticle
          key={`${livingThemeId}-${spec.id}`}
          spec={spec}
          kind={livingTheme.particleKind}
          color={livingTheme.particleColors[spec.colorIndex % livingTheme.particleColors.length]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  orbA: {
    position: 'absolute',
    top: -90,
    right: -80,
    width: 280,
    height: 280,
    borderRadius: 160,
  },
  orbB: {
    position: 'absolute',
    bottom: 80,
    left: -100,
    width: 260,
    height: 260,
    borderRadius: 150,
  },
  moonBadge: {
    position: 'absolute',
    top: 76,
    right: 26,
  },
  particle: {
    position: 'absolute',
  },
});
