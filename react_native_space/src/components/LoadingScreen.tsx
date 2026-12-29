import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { BrandLogo } from '@/src/components/BrandLogo';
import { LivingThemeBackdrop } from '@/src/components/LivingThemeBackdrop';

export function LoadingScreen({ message = 'Senin için hazırlanıyor...' }: { message?: string }) {
  const { colors } = useTheme();
  const pulse = useRef(new Animated.Value(0)).current;
  const bar = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1350,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1350,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    const barLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(bar, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(bar, {
          toValue: 0,
          duration: 1100,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    barLoop.start();
    return () => {
      loop.stop();
      barLoop.stop();
    };
  }, [pulse, bar]);

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1.05] });
  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] });
  const barTranslate = bar.interpolate({ inputRange: [0, 1], outputRange: [-46, 46] });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LivingThemeBackdrop subtle />
      <View style={styles.centerBlock}>
        <Animated.View style={[styles.logoWrap, { opacity, transform: [{ scale }] }]}>
          <BrandLogo size={78} />
        </Animated.View>
        <Text
          style={[styles.brand, { color: colors.text }]}
          allowFontScaling={false}
          textBreakStrategy="simple"
        >
          Pusena
        </Text>
        <Text
          style={[styles.sub, { color: colors.textSecondary }]}
          allowFontScaling={false}
          textBreakStrategy="simple"
        >
          {message}
        </Text>
        <View style={[styles.barTrack, { backgroundColor: colors.border }]}>
          <Animated.View
            style={[
              styles.barFill,
              { backgroundColor: colors.primary, transform: [{ translateX: barTranslate }] },
            ]}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  centerBlock: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoWrap: {
    marginBottom: 14,
  },
  brand: {
    width: '100%',
    textAlign: 'center',
    fontFamily: Fonts.serifSemiBold,
    fontSize: 28,
    lineHeight: 36,
    letterSpacing: 0.2,
    includeFontPadding: false,
    paddingHorizontal: 16,
  },
  sub: {
    width: '100%',
    textAlign: 'center',
    fontFamily: Fonts.sansMedium,
    fontSize: 13.5,
    lineHeight: 20,
    marginTop: 6,
    includeFontPadding: false,
    paddingHorizontal: 20,
  },
  barTrack: {
    width: 112,
    height: 3.5,
    borderRadius: 2,
    overflow: 'hidden',
    marginTop: 18,
    alignItems: 'center',
  },
  barFill: {
    width: 48,
    height: '100%',
    borderRadius: 2,
  },
});
