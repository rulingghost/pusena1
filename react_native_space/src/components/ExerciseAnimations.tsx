import React from 'react';
import { StyleSheet, View, type ImageSourcePropType } from 'react-native';
import { useTheme } from '@/src/theme/useTheme';
import { AppImages } from '@/src/theme/images';
import { getRecessedWell } from '@/src/theme/embossed';
import { SeamlessClayVisual, type ClayMotionKind } from '@/src/components/SeamlessClayVisual';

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

const EXERCISE_SCULPTURE_MAP: Record<
  ExerciseAnimType,
  { source: ImageSourcePropType; motion: ClayMotionKind; duration: number }
> = {
  yoga_stretch: { source: AppImages.clayPoseYoga, motion: 'sway', duration: 2800 },
  walk: { source: AppImages.clayPoseWalk, motion: 'walk', duration: 1500 },
  pelvic_breath: { source: AppImages.clayPoseBreath, motion: 'breathe', duration: 3000 },
  cat_cow: { source: AppImages.clayPoseCatcow, motion: 'bridge', duration: 2400 },
  squat: { source: AppImages.clayPoseSquat, motion: 'squat', duration: 2000 },
  glute_bridge: { source: AppImages.clayPoseBridge, motion: 'bridge', duration: 2300 },
  pilates_core: { source: AppImages.clayPosePilates, motion: 'float', duration: 2200 },
  shoulder_stretch: { source: AppImages.clayPoseStretch, motion: 'stretch', duration: 2600 },
};

/**
 * Embossed soft-3D clay exercise sculpture stage inside a theme-harmonized
 * recessed cameo well. Uses true transparent RGBA clay PNGs so Light and Dark
 * modes across all 5 themes look completely seamless.
 */
export function AnimatedExerciseFigure({ type, size = 94 }: AnimatedExerciseFigureProps) {
  const { colors, isDark } = useTheme();
  const cfg = EXERCISE_SCULPTURE_MAP[type] ?? EXERCISE_SCULPTURE_MAP.yoga_stretch;
  const radius = Math.round(size * 0.27);

  return (
    <View
      style={[
        styles.pedestal,
        getRecessedWell(colors, isDark, false, radius),
        {
          width: size,
          height: size,
        },
      ]}
    >
      <SeamlessClayVisual
        source={cfg.source}
        size={size - 4}
        borderRadius={radius - 2}
        surfaceColor="transparent"
        motion={cfg.motion}
        duration={cfg.duration}
        showContactShadow
        isDark={isDark}
        innerScale={1.08}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  pedestal: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
