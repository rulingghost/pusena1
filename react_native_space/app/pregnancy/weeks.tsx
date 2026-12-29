import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import {
  usePregnancyControllerGet,
  usePregnancyControllerGetAllWeeks,
} from '@/src/api/generated/api';
import { LoadingScreen } from '@/src/components/LoadingScreen';
import type { WeekSummaryDto } from '@/src/api/generated/schemas';
import { EditorialScreen } from '@/src/components/ScreenShell';
import { triggerHaptic } from '@/src/components/MotionKit';

export default function WeeksScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const router = useRouter();
  const { data, isLoading } = usePregnancyControllerGetAllWeeks();
  const { data: preg } = usePregnancyControllerGet({ query: { retry: false } });
  const currentWeek = preg?.currentWeek ?? 0;

  if (isLoading) return <LoadingScreen />;

  const renderWeek = ({ item }: { item: WeekSummaryDto }) => {
    const isCurrent = item?.weekNumber === currentWeek;
    const isPast = (item?.weekNumber ?? 0) < currentWeek;
    return (
      <Pressable
        style={[
          styles.weekCard,
          {
            backgroundColor: isCurrent ? colors.accentLight : colors.card,
            borderColor: isCurrent ? colors.primary : colors.border,
          },
        ]}
        onPress={() => {
          triggerHaptic('selection');
          router.push(`/pregnancy/${item?.weekNumber}`);
        }}
      >
        <View
          style={[
            styles.weekBadge,
            {
              backgroundColor: isCurrent
                ? colors.primary
                : isPast
                  ? colors.floTealLight
                  : colors.inputBg,
            },
          ]}
        >
          <Text
            style={[
              styles.weekBadgeText,
              {
                color: isCurrent ? '#FFFFFF' : isPast ? colors.floTeal : colors.textSecondary,
              },
            ]}
          >
            {item?.weekNumber}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.weekTitle, { color: colors.text }]}>
            {item?.title ?? `${item?.weekNumber}. hafta`}
          </Text>
          {item?.babySize ? (
            <Text style={[styles.weekSize, { color: colors.textSecondary }]}>
              {item.babySize}
            </Text>
          ) : null}
        </View>
        {isCurrent && (
          <View style={[styles.currentTag, { backgroundColor: colors.primary }]}>
            <Text style={styles.currentTagText}>Şu an</Text>
          </View>
        )}
        <Ionicons name="chevron-forward" size={17} color={colors.textMuted} />
      </Pressable>
    );
  };

  return (
    <EditorialScreen
      kicker="1–40 hafta"
      title="Tüm haftalar"
      subtitle="Hafta hafta bebek ve anne gelişim rehberi"
      scrollable={false}
    >
      <FlatList
        data={data?.weeks ?? []}
        keyExtractor={(item, idx) => String(item?.weekNumber ?? idx)}
        renderItem={renderWeek}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 18,
          paddingTop: 4,
          paddingBottom: Math.max(insets.bottom + 24, 32),
        }}
      />
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  weekCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 8,
    gap: 12,
  },
  weekBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekBadgeText: { fontFamily: Fonts.serifSemiBold, fontSize: 16 },
  weekTitle: { fontFamily: Fonts.sansBold, fontSize: 14 },
  weekSize: { fontFamily: Fonts.sansRegular, fontSize: 12, marginTop: 2 },
  currentTag: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 10 },
  currentTagText: { fontFamily: Fonts.sansBold, color: '#FFFFFF', fontSize: 10.5 },
});
