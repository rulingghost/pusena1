import React from 'react';
import { View, ActivityIndicator, Text, StyleSheet } from 'react-native';
import { useTheme } from '@/src/theme/useTheme';
import { BrandLogo } from '@/src/components/BrandLogo';
import { Fonts } from '@/src/theme/typography';

export function LoadingScreen() {
  const { colors } = useTheme();
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <BrandLogo size={88} />
      <Text style={[styles.wordmark, { color: colors.text }]}>Pusena</Text>
      <ActivityIndicator size="small" color={colors.primary} style={{ marginTop: 22 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  wordmark: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 22,
    letterSpacing: 0.4,
    marginTop: 14,
  },
});
