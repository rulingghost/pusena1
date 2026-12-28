import React, { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/src/api/queryClient';
import { AuthProvider } from '@/src/contexts/AuthContext';
import { ThemeProvider, useAppTheme } from '@/src/contexts/ThemeContext';
import { LanguageProvider } from '@/src/contexts/LanguageContext';
import { ErrorBoundary } from '@/src/components/ErrorBoundary';
import { GenderThemeSync } from '@/src/components/GenderThemeSync';
import { LoadingScreen } from '@/src/components/LoadingScreen';
import { loadApiBase } from '@/src/api/apiBase';
import { hydrateQueryCache, watchQueryCache } from '@/src/api/queryPersist';
import { StatusBar, View } from 'react-native';
import { AppAlertProvider } from '@/src/components/AppAlert';
import { PartnerLocationSync } from '@/src/location/PartnerLocationSync';
import { LiveAlertsSync } from '@/src/notifications/LiveAlertsSync';
import { FontAssets } from '@/src/theme/typography';
import '@/src/location/backgroundShare';

SplashScreen.preventAutoHideAsync().catch(() => {});

watchQueryCache(queryClient);

/** Kayıtlı sunucu adresi ve tipografi fontları ilk ekran açılmadan önce yüklenir. */
function ApiBaseGate({ children }: { children: React.ReactNode }) {
  const [apiReady, setApiReady] = useState(false);
  const [fontsLoaded, fontError] = useFonts(FontAssets);

  useEffect(() => {
    Promise.all([loadApiBase(), hydrateQueryCache(queryClient)]).finally(() => setApiReady(true));
  }, []);

  const ready = apiReady && (fontsLoaded || Boolean(fontError));

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [ready]);

  if (!ready) return <LoadingScreen />;
  return <>{children}</>;
}

function ThemedStatusBar() {
  const { isDark } = useAppTheme();
  return <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />;
}

function RootNavigator() {
  const { colors } = useAppTheme();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ThemedStatusBar />
      <GenderThemeSync />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'fade_from_bottom',
          animationDuration: 300,
          gestureEnabled: true,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="index" options={{ animation: 'fade' }} />
        <Stack.Screen name="onboarding" options={{ animation: 'fade', animationDuration: 360 }} />
        <Stack.Screen name="auth" options={{ animation: 'fade', animationDuration: 320 }} />
        <Stack.Screen name="setup" options={{ animation: 'slide_from_right', animationDuration: 320 }} />
        <Stack.Screen name="tabs" options={{ animation: 'fade', animationDuration: 340 }} />
        <Stack.Screen
          name="notifications"
          options={{ headerShown: false, animation: 'slide_from_bottom', animationDuration: 300 }}
        />
        <Stack.Screen name="pregnancy" options={{ headerShown: false, animation: 'ios_from_right' }} />
        <Stack.Screen name="period" options={{ headerShown: false, animation: 'ios_from_right' }} />
        <Stack.Screen name="story" options={{ headerShown: false, animation: 'ios_from_right' }} />
        <Stack.Screen name="community" options={{ headerShown: false, animation: 'ios_from_right' }} />
        <Stack.Screen name="profile" options={{ headerShown: false, animation: 'ios_from_right' }} />
        <Stack.Screen name="admin" options={{ headerShown: false, animation: 'ios_from_right' }} />
        <Stack.Screen name="articles" options={{ headerShown: false, animation: 'ios_from_right' }} />
      </Stack>
    </View>
  );
}

export default function RootLayout() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <LanguageProvider>
            <ApiBaseGate>
              <AuthProvider>
                <AppAlertProvider>
                  <PartnerLocationSync />
                  <LiveAlertsSync />
                  <RootNavigator />
                </AppAlertProvider>
              </AuthProvider>
            </ApiBaseGate>
          </LanguageProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
