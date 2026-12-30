import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Dimensions, Easing, Image, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Path, Polygon, Stop } from 'react-native-svg';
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
  depth: number;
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
    const depth = i % 3 === 0 ? 1 : 0.72;

    list.push({
      id: i,
      x: 12 + r1 * (SCREEN_W - 36),
      y: 26 + r2 * (SCREEN_H * 0.68),
      size: Math.round((9 + r3 * 12) * depth),
      duration: Math.round((7800 + r1 * 6200) / depth),
      delay: Math.round(r2 * 4500),
      sway: 16 + Math.round(r3 * 26),
      colorIndex: i,
      rotateStart: Math.round(r1 * 210),
      depth,
    });
  }
  return list;
}

function ParticleGlyph({ kind, size, color }: { kind: ParticleKind; size: number; color: string }) {
  if (kind === 'petals') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path
          d="M12 2.2C16.2 5.4 19.6 10.2 18.2 15.2C17 19.4 13.6 21.4 12 21.8C10.4 21.4 7 19.4 5.8 15.2C4.4 10.2 7.8 5.4 12 2.2Z"
          fill={color}
          opacity={0.76}
        />
        <Path
          d="M12 5C12.7 9 12.6 14 12 19.2"
          stroke="#FFFFFF"
          strokeWidth={0.85}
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
          d="M12 1.8L13.9 9.5L22 12L13.9 14.5L12 22.2L10.1 14.5L2 12L10.1 9.5L12 1.8Z"
          fill={color}
          opacity={0.88}
        />
      </Svg>
    );
  }

  if (kind === 'bubbles') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Circle
          cx="12"
          cy="12"
          r="9"
          fill={color}
          fillOpacity={0.14}
          stroke={color}
          strokeWidth={1.15}
          strokeOpacity={0.5}
        />
        <Circle cx="9" cy="8.6" r="1.9" fill="#FFFFFF" fillOpacity={0.68} />
      </Svg>
    );
  }

  // fireflies (pollen) or sunmotes
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="12" r="9.5" fill={color} fillOpacity={0.18} />
      <Circle cx="12" cy="12" r="4.5" fill={color} fillOpacity={0.65} />
      <Circle cx="12" cy="12" r="1.9" fill="#FFFDF6" fillOpacity={0.82} />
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
          Animated.delay(spec.delay % 2600),
          Animated.timing(pulse, {
            toValue: 1,
            duration: 2100 + (spec.id % 4) * 500,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(pulse, {
            toValue: 0,
            duration: 2100 + (spec.id % 4) * 500,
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
    const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.22, 0.92] });
    const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.65, 1.15] });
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
    outputRange: isFalling ? [-28, SCREEN_H * 0.9] : [SCREEN_H * 0.84, -36],
  });
  const translateX = progress.interpolate({
    inputRange: [0, 0.25, 0.5, 0.75, 1],
    outputRange: isFalling
      ? [-12, spec.sway * 0.7, -spec.sway * 0.5, spec.sway, -spec.sway * 0.3]
      : [0, spec.sway, -spec.sway * 0.55, spec.sway * 0.6, -spec.sway * 0.35],
  });
  const rotate = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [`${spec.rotateStart}deg`, `${spec.rotateStart + (isFalling ? 240 : 45)}deg`],
  });
  const opacity = progress.interpolate({
    inputRange: [0, 0.14, 0.84, 1],
    outputRange: [0, 0.82 * spec.depth, 0.68 * spec.depth, 0],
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
 * Scene-coupled SVG animations tailored to each hand-painted world:
 * - Sakura: gently swaying blossom bough silhouette
 * - Moonlight: breathing crescent moon, drifting mist cloud, periodic shooting star
 * - Meadow (Anadolu Cayiri): gently swaying olive & herb sprigs at lower corners
 * - Sunlit: breathing diagonal golden morning sunbeams from upper-left
 * - Ocean (Ege Sabahi): rhythmic layered watercolor wave swells along bottom edge
 */
function SceneCoupledLayer({
  kind,
  swayAnim,
  waveAnim,
  shootingAnim,
  subtle,
}: {
  kind: ParticleKind;
  swayAnim: Animated.Value;
  waveAnim: Animated.Value;
  shootingAnim: Animated.Value;
  subtle: boolean;
}) {
  if (kind === 'petals') {
    const rot = swayAnim.interpolate({ inputRange: [0, 1], outputRange: ['-1.8deg', '2.2deg'] });
    return (
      <Animated.View
        pointerEvents="none"
        style={[
          styles.cornerBranchRight,
          {
            opacity: subtle ? 0.28 : 0.56,
            transform: [{ rotate: rot }],
          },
        ]}
      >
        <Svg width={170} height={110} viewBox="0 0 170 110">
          <Path
            d="M170 12C132 24 94 42 54 62C38 70 20 76 6 82"
            stroke="#7F5F5A"
            strokeWidth={2.2}
            strokeLinecap="round"
            fill="none"
            opacity={0.45}
          />
          <Circle cx="118" cy="30" r="8" fill="#E9A3B2" opacity={0.55} />
          <Circle cx="94" cy="43" r="6.5" fill="#F2C0CB" opacity={0.6} />
          <Circle cx="68" cy="54" r="7.5" fill="#E598A9" opacity={0.52} />
          <Circle cx="42" cy="68" r="5.5" fill="#F2C0CB" opacity={0.58} />
          <Circle cx="136" cy="24" r="5" fill="#F2C0CB" opacity={0.5} />
        </Svg>
      </Animated.View>
    );
  }

  if (kind === 'stars') {
    const moonY = swayAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -8] });
    const moonOpacity = swayAnim.interpolate({
      inputRange: [0, 1],
      outputRange: subtle ? [0.28, 0.44] : [0.58, 0.85],
    });
    const shootX = shootingAnim.interpolate({ inputRange: [0, 1], outputRange: [-40, SCREEN_W + 60] });
    const shootY = shootingAnim.interpolate({ inputRange: [0, 1], outputRange: [48, 260] });
    const shootOpacity = shootingAnim.interpolate({
      inputRange: [0, 0.08, 0.16, 0.25, 1],
      outputRange: [0, 0.9, 0.65, 0, 0],
    });

    return (
      <>
        <Animated.View
          pointerEvents="none"
          style={[styles.moonWrap, { opacity: moonOpacity, transform: [{ translateY: moonY }] }]}
        >
          <Svg width={66} height={66} viewBox="0 0 64 64">
            <Circle cx="32" cy="32" r="26" fill="#F4D89A" opacity={0.14} />
            <Path
              d="M38 11C25 13 17 24 19 36C21 48 33 55 45 52C35 51 28 43 27 33C26 23 30 15 38 11Z"
              fill="#F5D999"
              opacity={0.86}
            />
          </Svg>
        </Animated.View>

        {!subtle && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.shootingStar,
              {
                opacity: shootOpacity,
                transform: [{ translateX: shootX }, { translateY: shootY }, { rotate: '28deg' }],
              },
            ]}
          >
            <Svg width={78} height={6} viewBox="0 0 78 6">
              <Defs>
                <SvgGradient id="starTail" x1="0" y1="0" x2="1" y2="0">
                  <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
                  <Stop offset="100%" stopColor="#F8E2AF" stopOpacity="0.95" />
                </SvgGradient>
              </Defs>
              <Path d="M0 3L74 3" stroke="url(#starTail)" strokeWidth={2.2} strokeLinecap="round" />
              <Circle cx="74" cy="3" r="2.6" fill="#FFF9E8" />
            </Svg>
          </Animated.View>
        )}
      </>
    );
  }

  if (kind === 'sunmotes') {
    const rayOpacity = swayAnim.interpolate({
      inputRange: [0, 1],
      outputRange: subtle ? [0.18, 0.34] : [0.35, 0.65],
    });
    return (
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: rayOpacity }]}>
        <Svg width={SCREEN_W} height={SCREEN_H * 0.72} viewBox={`0 0 ${SCREEN_W} ${SCREEN_H * 0.72}`}>
          <Defs>
            <SvgGradient id="sunRay" x1="0" y1="0" x2="0.8" y2="1">
              <Stop offset="0%" stopColor="#F7D996" stopOpacity="0.46" />
              <Stop offset="65%" stopColor="#F3CE8C" stopOpacity="0.12" />
              <Stop offset="100%" stopColor="#F3CE8C" stopOpacity="0" />
            </SvgGradient>
          </Defs>
          <Polygon points={`0,0 ${SCREEN_W * 0.36},0 ${SCREEN_W * 0.92},${SCREEN_H * 0.62} ${SCREEN_W * 0.44},${SCREEN_H * 0.62}`} fill="url(#sunRay)" />
          <Polygon points={`0,${SCREEN_H * 0.08} ${SCREEN_W * 0.14},0 ${SCREEN_W * 0.56},${SCREEN_H * 0.58} ${SCREEN_W * 0.12},${SCREEN_H * 0.58}`} fill="url(#sunRay)" />
        </Svg>
      </Animated.View>
    );
  }

  if (kind === 'bubbles') {
    const waveX = waveAnim.interpolate({ inputRange: [0, 1], outputRange: [-18, 18] });
    const waveY = swayAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -6] });
    return (
      <Animated.View
        pointerEvents="none"
        style={[
          styles.coastalWaves,
          {
            opacity: subtle ? 0.28 : 0.52,
            transform: [{ translateX: waveX }, { translateY: waveY }],
          },
        ]}
      >
        <Svg width={SCREEN_W + 60} height={110} viewBox="0 0 460 110" preserveAspectRatio="none">
          <Path
            d="M0 44 C 80 22, 160 66, 240 42 C 320 18, 390 62, 460 40 L 460 110 L 0 110 Z"
            fill="#84C0BA"
            fillOpacity={0.28}
          />
          <Path
            d="M0 62 C 95 40, 175 84, 275 58 C 350 38, 415 74, 460 58 L 460 110 L 0 110 Z"
            fill="#5C9D9A"
            fillOpacity={0.22}
          />
          <Path
            d="M0 44 C 80 22, 160 66, 240 42 C 320 18, 390 62, 460 40"
            stroke="#FFFFFF"
            strokeWidth={1.6}
            strokeOpacity={0.55}
            fill="none"
          />
        </Svg>
      </Animated.View>
    );
  }

  // Meadow (Anadolu Cayiri) gently swaying olive sprigs
  const leafRot = swayAnim.interpolate({ inputRange: [0, 1], outputRange: ['-2.5deg', '2.5deg'] });
  return (
    <>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.meadowSprigLeft,
          {
            opacity: subtle ? 0.28 : 0.54,
            transform: [{ rotate: leafRot }],
          },
        ]}
      >
        <Svg width={96} height={120} viewBox="0 0 96 120">
          <Path d="M18 118C26 84 40 46 62 14" stroke="#5E7A5B" strokeWidth={2} strokeLinecap="round" fill="none" />
          <Path d="M31 82C16 74 12 62 18 54C28 60 34 70 31 82Z" fill="#7D9B74" opacity={0.62} />
          <Path d="M40 62C56 58 64 46 62 36C50 40 42 50 40 62Z" fill="#6F8C68" opacity={0.55} />
          <Path d="M48 44C36 36 34 24 40 16C49 22 53 33 48 44Z" fill="#92AA89" opacity={0.58} />
        </Svg>
      </Animated.View>
    </>
  );
}

/**
 * Full-screen living painted world backdrop.
 * Renders the active theme's 9:16 watercolor artwork with subtle Ken-Burns camera
 * breathing, readability scrim, scene-coupled SVG motion, and native-driver particles.
 * Zero hard flat CSS circles.
 */
export function LivingThemeBackdrop({ subtle = false }: { subtle?: boolean }) {
  const { isDark, livingTheme, livingThemeId } = useTheme();
  const camera = useRef(new Animated.Value(0)).current;
  const sway = useRef(new Animated.Value(0)).current;
  const wave = useRef(new Animated.Value(0)).current;
  const shooting = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const camLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(camera, {
          toValue: 1,
          duration: 13500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(camera, {
          toValue: 0,
          duration: 13500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    const swayLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(sway, {
          toValue: 1,
          duration: 4200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(sway, {
          toValue: 0,
          duration: 4200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    const waveLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(wave, {
          toValue: 1,
          duration: 6000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(wave, {
          toValue: 0,
          duration: 6000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    const shootLoop = Animated.loop(
      Animated.sequence([
        Animated.delay(2400),
        Animated.timing(shooting, {
          toValue: 1,
          duration: 8600,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.timing(shooting, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    );

    camLoop.start();
    swayLoop.start();
    waveLoop.start();
    shootLoop.start();
    return () => {
      camLoop.stop();
      swayLoop.stop();
      waveLoop.stop();
      shootLoop.stop();
    };
  }, [camera, shooting, sway, wave]);

  const particles = useMemo(
    () => buildParticles(subtle ? 6 : 10, livingThemeId.length * 17),
    [subtle, livingThemeId],
  );

  const surface = isDark ? livingTheme.dark : livingTheme.light;
  const imgScale = camera.interpolate({ inputRange: [0, 1], outputRange: [1.03, 1.075] });
  const imgX = camera.interpolate({ inputRange: [0, 1], outputRange: [-6, 6] });
  const imgY = camera.interpolate({ inputRange: [0, 1], outputRange: [-8, 8] });

  const isMoonlightLight = livingThemeId === 'moonlight' && !isDark;

  const imgOpacity =
    livingThemeId === 'moonlight'
      ? isDark
        ? subtle ? 0.64 : 0.88
        : 0
      : isDark
        ? subtle ? 0.14 : 0.22
        : subtle ? 0.50 : 0.78;

  const veilColors: readonly [string, string, string] = isMoonlightLight
    ? (['#E6ECFA', '#F2EFF9', '#F6F8FD'] as const)
    : subtle
      ? [surface.veilMid, surface.veilMid, surface.veilBottom]
      : [surface.veilTop, surface.veilMid, surface.veilBottom];

  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: surface.background }]} pointerEvents="none">
      {/* Full-screen hand-painted watercolor world (hidden for Moonlight light mode in favor of pearlescent sky) */}
      {imgOpacity > 0 && (
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              opacity: imgOpacity,
              transform: [{ scale: imgScale }, { translateX: imgX }, { translateY: imgY }],
            },
          ]}
        >
          <Image
            source={livingTheme.backgroundImage}
            style={styles.bgImage}
            resizeMode="cover"
          />
        </Animated.View>
      )}

      {/* Calibrated readability veil tuned per light/dark surface */}
      <LinearGradient
        colors={veilColors}
        locations={[0, 0.48, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* Ambient nocturnal/daytime dual-hue luminance glow */}
      {(isDark || isMoonlightLight) && (
        <>
          <LinearGradient
            colors={[surface.orbA, 'transparent']}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.85, y: 0.55 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            colors={['transparent', surface.orbB]}
            start={{ x: 0.2, y: 0.45 }}
            end={{ x: 0.95, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        </>
      )}

      {/* Scene-coupled animated botanical / sky / water layer */}
      <SceneCoupledLayer
        kind={livingTheme.particleKind}
        swayAnim={sway}
        waveAnim={wave}
        shootingAnim={shooting}
        subtle={subtle || isMoonlightLight}
      />

      {/* Depth-layered living particles */}
      {particles.map((spec) => (
        <AnimatedParticle
          key={`${livingThemeId}-${spec.id}`}
          spec={spec}
          kind={livingTheme.particleKind}
          color={
            isMoonlightLight
              ? (['#8EA4DB', '#B79AD6', '#DFBE7A', '#6D85C2'] as const)[spec.colorIndex % 4]
              : livingTheme.particleColors[spec.colorIndex % livingTheme.particleColors.length]
          }
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bgImage: {
    width: '100%',
    height: '100%',
  },
  cornerBranchRight: {
    position: 'absolute',
    top: -8,
    right: -12,
  },
  moonWrap: {
    position: 'absolute',
    top: 66,
    right: 22,
  },
  shootingStar: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  coastalWaves: {
    position: 'absolute',
    left: -30,
    right: -30,
    bottom: -6,
  },
  meadowSprigLeft: {
    position: 'absolute',
    bottom: -6,
    left: -8,
  },
  particle: {
    position: 'absolute',
  },
});
