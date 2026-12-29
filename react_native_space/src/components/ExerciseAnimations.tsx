import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { useTheme } from '@/src/theme/useTheme';

export type ExerciseAnimType =
  | 'yoga_stretch'
  | 'walk'
  | 'pelvic_breath'
  | 'cat_cow'
  | 'squat'
  | 'glute_bridge'
  | 'pilates_core'
  | 'shoulder_stretch';

interface AnimatedExerciseFigureProps {
  type: ExerciseAnimType;
  size?: number;
}

/**
 * Clean, human-crafted animated SVG exercise demonstrator.
 * Renders a smooth articulated figure looping the exact movement pattern
 * for every recommended exercise in Cycle Fitness.
 */
export function AnimatedExerciseFigure({ type, size = 82 }: AnimatedExerciseFigureProps) {
  const { colors, isDark } = useTheme();
  const loopVal = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const duration =
      type === 'walk'
        ? 1100
        : type === 'squat'
          ? 1700
          : type === 'pelvic_breath'
            ? 2600
            : 1900;

    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(loopVal, {
          toValue: 1,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(loopVal, {
          toValue: 0,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [loopVal, type]);

  const figureStroke = colors.primary;
  const accentStroke = colors.floTeal;
  const matColor = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(130,115,120,0.22)';
  const bgFill = isDark ? colors.primary + '18' : colors.accentLight;

  // Pose-specific smooth transforms
  const bobY = loopVal.interpolate({
    inputRange: [0, 1],
    outputRange:
      type === 'squat'
        ? [-4, 11]
        : type === 'glute_bridge'
          ? [3, -8]
          : type === 'cat_cow'
            ? [2, -5]
            : type === 'walk'
              ? [-2, 2]
              : [2, -4],
  });

  const swayRot = loopVal.interpolate({
    inputRange: [0, 1],
    outputRange:
      type === 'yoga_stretch'
        ? ['-7deg', '9deg']
        : type === 'walk'
          ? ['-6deg', '6deg']
          : type === 'shoulder_stretch'
            ? ['-5deg', '5deg']
            : type === 'pilates_core'
              ? ['-4deg', '6deg']
              : ['0deg', '0deg'],
  });

  const breathScale = loopVal.interpolate({
    inputRange: [0, 1],
    outputRange:
      type === 'pelvic_breath'
        ? [0.92, 1.09]
        : type === 'shoulder_stretch'
          ? [0.96, 1.05]
          : [0.98, 1.02],
  });

  const shiftX = loopVal.interpolate({
    inputRange: [0, 1],
    outputRange: type === 'walk' ? [-4, 4] : [0, 0],
  });

  return (
    <View
      style={[
        styles.stage,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.24),
          backgroundColor: bgFill,
          borderColor: colors.border,
        },
      ]}
    >
      {/* Static floor mat */}
      <Svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        style={StyleSheet.absoluteFill}
      >
        <Rect x="12" y="82" width="76" height="4" rx="2" fill={matColor} />
      </Svg>

      {/* Articulated moving human figure */}
      <Animated.View
        style={{
          transform: [
            { translateX: shiftX },
            { translateY: bobY },
            { rotate: swayRot },
            { scale: breathScale },
          ],
        }}
      >
        <Svg width={size} height={size} viewBox="0 0 100 100">
          {type === 'yoga_stretch' && (
            <>
              {/* Cross-legged restorative yoga stretch with raised arm arc */}
              <Circle cx="50" cy="28" r="7.5" fill={figureStroke} />
              <Path
                d="M50 37 L50 62"
                stroke={figureStroke}
                strokeWidth="5.5"
                strokeLinecap="round"
              />
              {/* Graceful raised arms */}
              <Path
                d="M50 43 Q32 34 26 22 M50 43 Q68 34 74 22"
                stroke={accentStroke}
                strokeWidth="4.2"
                strokeLinecap="round"
                fill="none"
              />
              {/* Seated lotus legs */}
              <Path
                d="M50 62 Q30 66 26 76 L74 76 Q70 66 50 62"
                stroke={figureStroke}
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </>
          )}

          {type === 'walk' && (
            <>
              {/* Brisk walking human profile */}
              <Circle cx="54" cy="21" r="7" fill={figureStroke} />
              <Line
                x1="52"
                y1="29"
                x2="48"
                y2="54"
                stroke={figureStroke}
                strokeWidth="5.5"
                strokeLinecap="round"
              />
              {/* Swinging arms */}
              <Path
                d="M51 35 L36 45 M51 35 L66 43"
                stroke={accentStroke}
                strokeWidth="4.2"
                strokeLinecap="round"
              />
              {/* Striding legs */}
              <Path
                d="M48 54 L34 77 M48 54 L64 76"
                stroke={figureStroke}
                strokeWidth="5"
                strokeLinecap="round"
              />
              {/* Motion speed lines */}
              <Line x1="16" y1="36" x2="26" y2="36" stroke={accentStroke} strokeWidth="2" strokeLinecap="round" opacity={0.55} />
              <Line x1="12" y1="46" x2="24" y2="46" stroke={accentStroke} strokeWidth="2" strokeLinecap="round" opacity={0.35} />
            </>
          )}

          {type === 'pelvic_breath' && (
            <>
              {/* Calm seated diaphragmatic breath aura + figure */}
              <Circle cx="50" cy="48" r="24" fill={accentStroke} fillOpacity={0.16} />
              <Circle cx="50" cy="29" r="7" fill={figureStroke} />
              <Line
                x1="50"
                y1="37"
                x2="50"
                y2="62"
                stroke={figureStroke}
                strokeWidth="5.5"
                strokeLinecap="round"
              />
              {/* Hands resting gently on belly/knees */}
              <Path
                d="M50 43 Q37 50 42 58 M50 43 Q63 50 58 58"
                stroke={accentStroke}
                strokeWidth="4"
                strokeLinecap="round"
                fill="none"
              />
              <Path
                d="M50 62 L30 76 L70 76 Z"
                stroke={figureStroke}
                strokeWidth="4.5"
                strokeLinejoin="round"
                fill="none"
              />
            </>
          )}

          {type === 'cat_cow' && (
            <>
              {/* Quadruped spine mobility cat-cow pose */}
              <Circle cx="74" cy="44" r="6.8" fill={figureStroke} />
              {/* Arched flexible spine */}
              <Path
                d="M30 50 Q50 36 68 48"
                stroke={figureStroke}
                strokeWidth="5.5"
                strokeLinecap="round"
                fill="none"
              />
              {/* Supporting arms */}
              <Line
                x1="67"
                y1="49"
                x2="68"
                y2="78"
                stroke={accentStroke}
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              {/* Kneeling thighs & shins */}
              <Path
                d="M31 51 L31 76 L18 76"
                stroke={figureStroke}
                strokeWidth="4.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </>
          )}

          {type === 'squat' && (
            <>
              {/* Controlled strength squat figure */}
              <Circle cx="56" cy="22" r="7" fill={figureStroke} />
              {/* Forward-balanced arms */}
              <Line
                x1="53"
                y1="35"
                x2="74"
                y2="38"
                stroke={accentStroke}
                strokeWidth="4.2"
                strokeLinecap="round"
              />
              {/* Torso */}
              <Line
                x1="54"
                y1="30"
                x2="44"
                y2="52"
                stroke={figureStroke}
                strokeWidth="5.5"
                strokeLinecap="round"
              />
              {/* Bent knees & grounded feet */}
              <Path
                d="M44 52 L62 60 L54 78"
                stroke={figureStroke}
                strokeWidth="5.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </>
          )}

          {type === 'glute_bridge' && (
            <>
              {/* Supine glute bridge lift */}
              <Circle cx="22" cy="70" r="6.5" fill={figureStroke} />
              {/* Shoulders -> lifted hips -> bent knees -> feet */}
              <Path
                d="M29 73 L56 54 L72 58 L72 78"
                stroke={figureStroke}
                strokeWidth="5.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
              {/* Stabilizing arm on mat */}
              <Line
                x1="34"
                y1="74"
                x2="58"
                y2="76"
                stroke={accentStroke}
                strokeWidth="3.8"
                strokeLinecap="round"
              />
              {/* Lift arrow */}
              <Path
                d="M52 44 L56 38 L60 44"
                stroke={accentStroke}
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </>
          )}

          {type === 'pilates_core' && (
            <>
              {/* Mat pilates controlled core / dead-bug */}
              <Circle cx="22" cy="71" r="6.5" fill={figureStroke} />
              <Line
                x1="29"
                y1="74"
                x2="58"
                y2="74"
                stroke={figureStroke}
                strokeWidth="5.2"
                strokeLinecap="round"
              />
              {/* Raised arm & tabletop leg */}
              <Line
                x1="34"
                y1="73"
                x2="38"
                y2="46"
                stroke={accentStroke}
                strokeWidth="4.2"
                strokeLinecap="round"
              />
              <Path
                d="M58 74 L60 52 L78 52"
                stroke={figureStroke}
                strokeWidth="4.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </>
          )}

          {type === 'shoulder_stretch' && (
            <>
              {/* Upright chest & shoulder opening stretch */}
              <Circle cx="50" cy="23" r="7.2" fill={figureStroke} />
              <Line
                x1="50"
                y1="31"
                x2="50"
                y2="60"
                stroke={figureStroke}
                strokeWidth="5.5"
                strokeLinecap="round"
              />
              {/* Wide open stretching arms */}
              <Path
                d="M22 36 Q36 44 50 40 Q64 44 78 36"
                stroke={accentStroke}
                strokeWidth="4.4"
                strokeLinecap="round"
                fill="none"
              />
              {/* Grounded stance */}
              <Path
                d="M50 60 L38 79 M50 60 L62 79"
                stroke={figureStroke}
                strokeWidth="5"
                strokeLinecap="round"
              />
            </>
          )}
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
