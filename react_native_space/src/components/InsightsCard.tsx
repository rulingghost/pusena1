import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { useInsights, type Insight, type InsightLevel } from '@/src/api/bloomClient';
import { triggerHaptic } from '@/src/components/MotionKit';

function getLevelMeta(
  level: InsightLevel,
  colors: ReturnType<typeof useTheme>['colors'],
): { color: string; icon: keyof typeof Ionicons.glyphMap } {
  switch (level) {
    case 'tip':
      return { color: colors.accent, icon: 'bulb-outline' };
    case 'warning':
      return { color: colors.warning, icon: 'alert-circle-outline' };
    case 'danger':
      return { color: colors.danger, icon: 'warning-outline' };
    case 'success':
      return { color: colors.success, icon: 'checkmark-circle-outline' };
    case 'info':
    default:
      return { color: colors.floTeal, icon: 'information-circle-outline' };
  }
}

function InsightRow({ item }: { item: Insight }) {
  const { colors } = useTheme();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const style = getLevelMeta(item.level, colors);

  return (
    <Pressable
      onPress={() => {
        triggerHaptic('light');
        setOpen((v) => !v);
      }}
      style={[
        styles.card,
        { backgroundColor: colors.cardElevated, borderColor: style.color + '38' },
      ]}
    >
      <View style={styles.cardTop}>
        <View style={[styles.iconBox, { backgroundColor: style.color + '18' }]}>
          <Ionicons name={style.icon} size={16} color={style.color} />
        </View>
        <Text style={[styles.cardTitle, { color: colors.text }]} numberOfLines={open ? undefined : 2}>
          {item.title}
        </Text>
        <Ionicons
          name={open ? 'chevron-up' : 'chevron-down'}
          size={16}
          color={colors.textMuted}
        />
      </View>
      {open ? (
        <View style={[styles.detail, { borderTopColor: colors.border }]}>
          <Text style={[styles.cardBody, { color: colors.textSecondary }]}>{item.body}</Text>
          {item.route ? (
            <Pressable
              style={[styles.actionBtn, { backgroundColor: style.color + '16' }]}
              onPress={() => router.push(item.route as any)}
            >
              <Text style={[styles.actionText, { color: style.color }]}>
                {item.action ?? 'İncele'}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </Pressable>
  );
}

export function InsightsCard({
  limit = 2,
  showHeader = true,
}: {
  limit?: number;
  showHeader?: boolean;
}) {
  const { colors } = useTheme();
  const { data, isLoading } = useInsights();
  const items = (data?.items ?? []).slice(0, Math.min(2, limit));

  if (isLoading && !data) {
    return <ActivityIndicator style={{ marginVertical: 12 }} color={colors.primary} />;
  }
  if (items.length === 0) return null;

  return (
    <View style={styles.container}>
      {showHeader ? (
        <Text style={[styles.heading, { color: colors.text }]}>Size özel notlar</Text>
      ) : null}
      {items.map((item) => (
        <InsightRow key={item.id} item={item} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
    marginBottom: 16,
  },
  heading: {
    fontSize: 17,
    fontFamily: Fonts.serifSemiBold,
    marginBottom: 2,
  },
  card: {
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBox: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    flex: 1,
    fontSize: 13.5,
    fontFamily: Fonts.sansSemiBold,
    lineHeight: 19,
  },
  detail: {
    marginTop: 10,
    paddingTop: 9,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  cardBody: {
    fontSize: 13,
    fontFamily: Fonts.sansRegular,
    lineHeight: 19,
  },
  actionBtn: {
    alignSelf: 'flex-start',
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  actionText: {
    fontSize: 12,
    fontFamily: Fonts.sansBold,
  },
});
