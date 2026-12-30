import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  StyleSheet,
  View,
  type ImageSourcePropType,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

export type ClayMotionKind =
  | 'float'
  | 'breathe'
  | 'lift'
  | 'walk'
  | 'squat'
  | 'bridge'
  | 'sway'
  | 'stretch';

interface SeamlessClayVisualProps {
  source: ImageSourcePropType;
  /** Optional second state artwork for smooth live cross-fading (e.g. Pelvic relaxed -> lifted) */
  activeSource?: ImageSourcePropType;
  /** When true, cross-fades toward activeSource (0..1 transition) */
  isActiveState?: boolean;
  /** Visual width/height in dp */
  size?: number;
  width?: number;
  height?: number;
  /** Edge feathering target color. Defaults to 'transparent' for true RGBA clay PNGs. */
  surfaceColor?: string;
  /** Border radius of the seamless container */
  borderRadius?: number;
  /** Soft clay motion preset */
  motion?: ClayMotionKind;
  /** Whether motion is currently looping */
  animate?: boolean;
  /** Cycle duration in ms */
  duration?: number;
  /** Show subtle animated floor shadow under floating sculptures */
  showContactShadow?: boolean;
  /** Adapts contact shadow tint for dark vs light theme surfaces */
  isDark?: boolean;
  /** Optional inner scale to crop outer transparent margin tighter */
  innerScale?: number;
  /** Optional style override */
  style?: StyleProp<ViewStyle>;
}

/**
 * Renders a soft-3D matte clay sculpture (true alpha-transparent RGBA PNG) floating
 * cleanly over any Light or Dark theme card with native-driver breathing/lift animation
 * and an adaptive contact shadow. Zero rectangular photo box in any theme.
 */
export function SeamlessClayVisual({
  source,
  activeSource,
  isActiveState = false,
  size = 120,
  width,
  height,
  surfaceColor = 'transparent',
  borderRadius = 26,
  motion = 'float',
  animate = true,
  duration = 2800,
  showContactShadow = true,
  isDark = false,
  innerScale = 1.06,
  style,
}: SeamlessClayVisualProps) {
  const w = width ?? size;
  const h = height ?? size;

  const loop = useRef(new Animated.Value(0)).current;
  const blend = useRef(new Animated.Value(isActiveState ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(blend, {
      toValue: isActiveState ? 1 : 0,
      duration: 620,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [blend, isActiveState]);

  useEffect(() => {
    if (!animate) {
      loop.setValue(0);
      return;
    }
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(loop, {
          toValue: 1,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(loop, {
          toValue: 0,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [animate, duration, loop]);

  const translateY =
    motion === 'squat'
      ? loop.interpolate({ inputRange: [0, 1], outputRange: [-3, 6] })
      : motion === 'bridge'
        ? loop.interpolate({ inputRange: [0, 1], outputRange: [3, -6] })
        : motion === 'walk'
          ? loop.interpolate({ inputRange: [0, 0.5, 1], outputRange: [-2.5, 1.5, -2.5] })
          : motion === 'lift'
            ? blend.interpolate({ inputRange: [0, 1], outputRange: [3, -7] })
            : loop.interpolate({ inputRange: [0, 1], outputRange: [1.5, -4.5] });

  const translateX =
    motion === 'walk'
      ? loop.interpolate({ inputRange: [0, 1], outputRange: [-3.5, 3.5] })
      : 0;

  const rotate =
    motion === 'sway'
      ? loop.interpolate({ inputRange: [0, 1], outputRange: ['-2.6deg', '2.6deg'] })
      : motion === 'walk'
        ? loop.interpolate({ inputRange: [0, 1], outputRange: ['-2deg', '2deg'] })
        : motion === 'stretch'
          ? loop.interpolate({ inputRange: [0, 1], outputRange: ['-1.8deg', '1.8deg'] })
          : '0deg';

  const scale =
    motion === 'breathe'
      ? loop.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1.045] })
      : motion === 'stretch'
        ? loop.interpolate({ inputRange: [0, 1], outputRange: [0.98, 1.04] })
        : motion === 'lift'
          ? blend.interpolate({ inputRange: [0, 1], outputRange: [0.99, 1.04] })
          : loop.interpolate({ inputRange: [0, 1], outputRange: [0.995, 1.02] });

  const shadowScaleX = loop.interpolate({
    inputRange: [0, 1],
    outputRange: motion === 'squat' ? [0.92, 1.08] : [1.04, 0.88],
  });
  const shadowOpacity = loop.interpolate({
    inputRange: [0, 1],
    outputRange: isDark ? [0.42, 0.22] : [0.18, 0.08],
  });

  const isTransparent = !surfaceColor || surfaceColor === 'transparent';
  const transparentEdge =
    !isTransparent && surfaceColor.startsWith('#') && surfaceColor.length === 7
      ? `${surfaceColor}00`
      : 'rgba(255,255,255,0)';

  const containerStyle: ViewStyle = {
    width: w,
    height: h,
    borderRadius,
    backgroundColor: isTransparent ? 'transparent' : surfaceColor,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  };

  return (
    <View style={[containerStyle, style]}>
      {/* Dynamic subtle contact shadow beneath floating sculpture */}
      {showContactShadow && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.contactShadow,
            {
              width: w * 0.54,
              height: Math.max(8, h * 0.09),
              borderRadius: Math.max(8, h * 0.06),
              bottom: Math.max(4, h * 0.06),
              backgroundColor: isDark ? 'rgba(0,0,0,0.48)' : 'rgba(60,45,50,0.18)',
              opacity: shadowOpacity,
              transform: [{ scaleX: shadowScaleX }],
            },
          ]}
        />
      )}

      {/* Animated transparent clay sculpture layer */}
      <Animated.View
        style={[
          styles.artWrap,
          {
            width: w,
            height: h,
            transform: [
              { translateX },
              { translateY },
              { rotate },
              { scale: Animated.multiply(scale, innerScale) },
            ],
          },
        ]}
      >
        <Image source={source} style={styles.artImg} resizeMode="contain" />
        {activeSource ? (
          <Animated.Image
            source={activeSource}
            style={[StyleSheet.absoluteFill, styles.artImg, { opacity: blend }]}
            resizeMode="contain"
          />
        ) : null}
      </Animated.View>

      {/* Only apply edge feathering when an explicit opaque surfaceColor is requested */}
      {!isTransparent && (
        <>
          <LinearGradient
            pointerEvents="none"
            colors={[surfaceColor, transparentEdge]}
            locations={[0, 1]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 0.14 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            pointerEvents="none"
            colors={[transparentEdge, surfaceColor]}
            locations={[0.86, 1]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            pointerEvents="none"
            colors={[surfaceColor, transparentEdge]}
            locations={[0, 1]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 0.14, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            pointerEvents="none"
            colors={[transparentEdge, surfaceColor]}
            locations={[0.86, 1]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  artWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  artImg: {
    width: '100%',
    height: '100%',
  },
  contactShadow: {
    position: 'absolute',
    alignSelf: 'center',
  },
});
