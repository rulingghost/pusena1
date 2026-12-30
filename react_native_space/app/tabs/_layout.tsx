import React, { useEffect, useRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs, Redirect } from 'expo-router';
import { useAuth } from '@/src/contexts/AuthContext';
import { LoadingScreen } from '@/src/components/LoadingScreen';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { useBloomAlertSync } from '@/src/notifications/useBloomAlertSync';
import { triggerHaptic } from '@/src/components/MotionKit';

const TAB_META: Record<
  string,
  {
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    iconOutline: keyof typeof Ionicons.glyphMap;
  }
> = {
  home: { label: 'Bugün', icon: 'sunny', iconOutline: 'sunny-outline' },
  articles: { label: 'Rehber', icon: 'book', iconOutline: 'book-outline' },
  community: { label: 'Topluluk', icon: 'chatbubbles', iconOutline: 'chatbubbles-outline' },
  story: { label: 'Partner', icon: 'heart', iconOutline: 'heart-outline' },
  profile: { label: 'Profil', icon: 'person', iconOutline: 'person-outline' },
};

function TabItemButton({
  routeKey,
  routeName,
  focused,
  onPress,
  onLongPress,
}: {
  routeKey: string;
  routeName: string;
  focused: boolean;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const { colors } = useTheme();
  const meta = TAB_META[routeName];
  const scale = useRef(new Animated.Value(focused ? 1.06 : 1)).current;
  const lift = useRef(new Animated.Value(focused ? -2 : 0)).current;
  const pillOpacity = useRef(new Animated.Value(focused ? 1 : 0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: focused ? 1.08 : 1,
        tension: 120,
        friction: 9,
        useNativeDriver: true,
      }),
      Animated.spring(lift, {
        toValue: focused ? -2 : 0,
        tension: 110,
        friction: 9,
        useNativeDriver: true,
      }),
      Animated.timing(pillOpacity, {
        toValue: focused ? 1 : 0,
        duration: 210,
        useNativeDriver: true,
      }),
    ]).start();
  }, [focused, lift, pillOpacity, scale]);

  if (!meta) return null;

  return (
    <Pressable
      key={routeKey}
      onPress={() => {
        triggerHaptic('selection');
        onPress();
      }}
      onLongPress={onLongPress}
      style={styles.tabItem}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={meta.label}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.activePill,
          {
            backgroundColor: colors.primary + '16',
            opacity: pillOpacity,
          },
        ]}
      />
      <Animated.View style={{ transform: [{ scale }, { translateY: lift }] }}>
        <Ionicons
          name={focused ? meta.icon : meta.iconOutline}
          size={21}
          color={focused ? colors.primary : colors.textMuted}
        />
      </Animated.View>
      <Text
        style={[
          styles.tabLabel,
          {
            color: focused ? colors.primary : colors.textMuted,
            fontFamily: focused ? Fonts.sansBold : Fonts.sansMedium,
          },
        ]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.78}
      >
        {meta.label}
      </Text>
    </Pressable>
  );
}

type CustomTabBarProps = {
  state: {
    index: number;
    routes: Array<{ key: string; name: string; params?: object }>;
  };
  emitter?: {
    emit: (event: {
      type: string;
      target?: string;
      canPreventDefault?: boolean;
    }) => { defaultPrevented?: boolean };
  };
  navigateToTab?: (routeKey: string) => void;
  navigation?: {
    emit: (event: {
      type: string;
      target?: string;
      canPreventDefault?: boolean;
    }) => { defaultPrevented?: boolean };
    navigate: (name: string, params?: object) => void;
  };
};

function FloatingAnimatedTabBar({ state, navigation, emitter, navigateToTab }: CustomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();

  // Hide the floating tab bar on hidden routes like `/tabs/messages` and `/tabs/tracking`
  // so it never covers the chat input bar or action buttons.
  const activeRoute = state.routes[state.index];
  if (!activeRoute || !TAB_META[activeRoute.name]) {
    return null;
  }

  const visibleRoutes = state.routes.filter((r) => Boolean(TAB_META[r.name]));

  return (
    <View
      style={[
        styles.barOuter,
        {
          paddingBottom: Math.max(insets.bottom, 10),
          backgroundColor: 'transparent',
        },
      ]}
      pointerEvents="box-none"
    >
      <View
        style={[
          styles.barPill,
          {
            backgroundColor: colors.tabBg,
            borderColor: colors.border,
            shadowColor: isDark ? '#000000' : '#2E1A22',
          },
        ]}
      >
        {visibleRoutes.map((route) => {
          const routeIndex = state.routes.findIndex((r) => r.key === route.key);
          const focused = state.index === routeIndex;

          const onPress = () => {
            const eventEmitter = emitter ?? navigation;
            const event = eventEmitter?.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event?.defaultPrevented) {
              if (typeof navigateToTab === 'function') {
                navigateToTab(route.key);
              } else {
                navigation?.navigate(route.name, route.params);
              }
            }
          };

          const onLongPress = () => {
            const eventEmitter = emitter ?? navigation;
            eventEmitter?.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <TabItemButton
              key={route.key}
              routeKey={route.key}
              routeName={route.name}
              focused={focused}
              onPress={onPress}
              onLongPress={onLongPress}
            />
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const { colors } = useTheme();

  useBloomAlertSync(isAuthenticated && !user?.isAdmin && !!user?.hasCompletedSetup);

  if (isLoading) return <LoadingScreen />;
  if (!isAuthenticated) return <Redirect href="/auth/login" />;
  if (user?.hasPassword === false) return <Redirect href="/auth/set-password" />;
  if (user?.isAdmin) return <Redirect href="/admin" />;
  if (!user?.hasCompletedSetup) return <Redirect href="/setup" />;

  return (
    <Tabs
      tabBar={(props) => <FloatingAnimatedTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="home" options={{ title: 'Bugün' }} />
      <Tabs.Screen name="articles" options={{ title: 'Rehber' }} />
      <Tabs.Screen name="community" options={{ title: 'Topluluk' }} />
      <Tabs.Screen name="story" options={{ title: 'Partner' }} />
      <Tabs.Screen name="messages" options={{ href: null }} />
      <Tabs.Screen name="profile" options={{ title: 'Profil' }} />
      <Tabs.Screen name="tracking" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  barOuter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 14,
    paddingTop: 4,
  },
  barPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 7,
    ...Platform.select({
      ios: {
        shadowOpacity: 0.10,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 5 },
      },
      android: {
        elevation: 8,
      },
    }),
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 5,
    position: 'relative',
  },
  activePill: {
    position: 'absolute',
    top: 1,
    bottom: 1,
    left: 4,
    right: 4,
    borderRadius: 16,
  },
  tabLabel: {
    fontSize: 10.5,
    marginTop: 2.5,
    letterSpacing: 0.1,
  },
});
