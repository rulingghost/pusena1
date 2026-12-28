import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { BrandLogo } from '@/src/components/BrandLogo';
import { LivingThemeBackdrop } from '@/src/components/LivingThemeBackdrop';

export function LoadingScreen() {
  const { colors } = useTheme();
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1300,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1300,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1.06] });
  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.75, 1] });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LivingThemeBackdrop subtle />
      <Animated.View style={[styles.logoWrap, { opacity, transform: [{ scale }] }]}>
        <BrandLogo size={76} />
      </Animated.View>
      <Text style={[styles.brand, { color: colors.text }]}>Pusena</Text>
      <Text style={[styles.sub, { color: colors.textMuted }]}>Senin için hazırlanıyor...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoWrap: {
    marginBottom: 14,
  },
  brand: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 26,
    letterSpacing: -0.2,
  },
  sub: {
    fontFamily: Fonts.sansMedium,
    fontSize: 13,
    marginTop: 6,
  },
});
