import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import {
  useNotificationsControllerAnswerAction,
  useNotificationsControllerClearAll,
  useNotificationsControllerGetAll,
  useNotificationsControllerMarkAllRead,
  useNotificationsControllerMarkRead,
  usePeriodControllerGet,
  usePregnancyControllerGet,
  useSpecialDatesControllerGetAll,
} from '@/src/api/generated/api';
import type { NotificationItemDto } from '@/src/api/generated/schemas';
import { InsightsCard } from '@/src/components/InsightsCard';
import { useAuth } from '@/src/contexts/AuthContext';
import { isMaleUser } from '@/src/utils/gender';
import { EditorialEmptyState, EditorialScreen } from '@/src/components/ScreenShell';
import { RevealView, triggerHaptic } from '@/src/components/MotionKit';

export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { user } = useAuth();
  const male = isMaleUser(user);
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data, isLoading, refetch } = useNotificationsControllerGetAll(
    { page: 1, limit: 50 },
    { query: { refetchInterval: 8000, refetchOnWindowFocus: true, staleTime: 0 } },
  );
  const { data: pregnancy } = usePregnancyControllerGet({ query: { retry: false } });
  const { data: period } = usePeriodControllerGet({ query: { retry: false } });
  const { data: dates } = useSpecialDatesControllerGetAll({ page: 1, limit: 8 });

  const markRead = useNotificationsControllerMarkRead();
  const markAllRead = useNotificationsControllerMarkAllRead();
  const clearAll = useNotificationsControllerClearAll();
  const answerAction = useNotificationsControllerAnswerAction();
  const [refreshing, setRefreshing] = useState(false);

  const periodDays = (() => {
    const next = (period as any)?.currentCycle?.nextPeriodDate;
    if (!next) return null;
    const days = Math.ceil((new Date(next).getTime() - Date.now()) / (24 * 60 * 60 * 1000));
    return Number.isNaN(days) ? null : days;
  })();

  const upcomingDates = (dates?.items ?? [])
    .filter((d) => d.daysUntil >= 0 && d.daysUntil <= 30)
    .slice(0, 3);

  const invalidateAll = useCallback(() => {
    refetch();
    queryClient.invalidateQueries({ queryKey: ['/api/notifications/unread-count'] });
  }, [refetch, queryClient]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    triggerHaptic('light');
    await refetch();
    queryClient.invalidateQueries({ queryKey: ['/api/notifications/unread-count'] });
    setRefreshing(false);
  }, [refetch, queryClient]);

  const handleMarkAllRead = () => {
    triggerHaptic('selection');
    markAllRead.mutate(undefined, { onSuccess: invalidateAll });
  };

  const handleClearAll = () => {
    Alert.alert(
      'Bildirimleri temizle',
      'Tüm bildirimler silinecek. Devam etmek istiyor musunuz?',
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Temizle',
          style: 'destructive',
          onPress: () => clearAll.mutate(undefined, { onSuccess: invalidateAll }),
        },
      ],
    );
  };

  const handleAnswer = (item: NotificationItemDto, answer: string) => {
    if (answerAction.isPending || item?.actionDone) return;
    triggerHaptic('light');
    answerAction.mutate(
      { id: item?.id, data: { answer } },
      {
        onSuccess: () => {
          invalidateAll();
          if (answer === 'yes' && item?.actionType === 'period_confirm') {
            Alert.alert('Kaydedildi', 'Regl başlangıcınız bugün olarak güncellendi.');
          }
        },
      },
    );
  };

  const handlePress = (item: NotificationItemDto) => {
    triggerHaptic('selection');
    if (!item?.isRead) {
      markRead.mutate({ id: item?.id }, { onSuccess: invalidateAll });
    }
    const mod = item?.module;
    const type = (item as any)?.type as string | undefined;

    if (type === 'postpartum_task') router.push('/pregnancy/postpartum');
    else if (type === 'couple_question') router.push('/story/daily-questions');
    else if (type === 'partner_nudge') router.push('/story/couple-requests');
    else if (type === 'couple_message') router.push('/story/couple-chat');
    else if (type === 'partner_paired') router.push('/tabs/story');
    else if (type === 'community_follow' && item?.referenceId) {
      router.push(`/community/user/${item.referenceId}`);
    } else if (mod === 'community' && item?.referenceId) {
      router.push(`/community/${item.referenceId}`);
    } else if (mod === 'pregnancy') router.push('/pregnancy');
    else if (mod === 'period') router.push('/period');
    else if (mod === 'relationship') router.push('/tabs/story');
  };

  const getIcon = (mod?: string, type?: string): keyof typeof Ionicons.glyphMap => {
    if (type === 'postpartum_task') return 'leaf-outline';
    if (type === 'partner_nudge') return 'hand-left-outline';
    if (type === 'couple_message' || type === 'community_comment') return 'chatbubble-outline';
    if (type === 'community_like') return 'heart-outline';
    if (type === 'community_follow') return 'person-add-outline';
    if (mod === 'pregnancy') return 'flower-outline';
    if (mod === 'period') return 'water-outline';
    if (mod === 'community') return 'chatbubbles-outline';
    if (mod === 'relationship') return 'heart-outline';
    return 'notifications-outline';
  };

  const getIconTone = (mod?: string) => {
    if (mod === 'pregnancy') return colors.floTeal;
    if (mod === 'period') return colors.primary;
    if (mod === 'community') return colors.primaryDark;
    if (mod === 'relationship') return colors.primary;
    return colors.primary;
  };

  const formatTime = (dateStr?: string) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return 'Az önce';
    if (diffMin < 60) return `${diffMin} dk önce`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `${diffHours} saat önce`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays} gün önce`;
    return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
  };

  const renderItem = ({ item, index }: { item: NotificationItemDto; index: number }) => {
    const tone = getIconTone(item?.module);
    return (
      <RevealView delay={Math.min(index * 20, 180)}>
        <Pressable
          style={[
            styles.notifCard,
            {
              backgroundColor: item?.isRead ? colors.card : colors.cardElevated,
              borderColor: item?.isRead ? colors.border : colors.primary + '44',
            },
          ]}
          onPress={() => handlePress(item)}
        >
          <View style={[styles.notifIcon, { backgroundColor: colors.accentLight }]}>
            <Ionicons name={getIcon(item?.module, (item as any)?.type)} size={20} color={tone} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.notifTitle, { color: colors.text }]}>{item?.title ?? ''}</Text>
            <Text style={[styles.notifBody, { color: colors.textSecondary }]} numberOfLines={2}>
              {item?.body ?? ''}
            </Text>
            <Text style={[styles.notifTime, { color: colors.textMuted }]}>
              {formatTime(item?.createdAt as unknown as string)}
            </Text>

            {item?.actionType && !item?.actionDone && (
              <View style={styles.actionRow}>
                <Pressable
                  disabled={answerAction.isPending}
                  style={[
                    styles.actionBtnYes,
                    { backgroundColor: colors.floTeal, opacity: answerAction.isPending ? 0.6 : 1 },
                  ]}
                  onPress={() => handleAnswer(item, 'yes')}
                >
                  <Text style={styles.actionBtnText}>Evet</Text>
                </Pressable>
                <Pressable
                  disabled={answerAction.isPending}
                  style={[
                    styles.actionBtnNo,
                    {
                      backgroundColor: colors.inputBg,
                      borderColor: colors.border,
                      opacity: answerAction.isPending ? 0.6 : 1,
                    },
                  ]}
                  onPress={() => handleAnswer(item, 'no')}
                >
                  <Text style={[styles.actionBtnText, { color: colors.text }]}>Hayır</Text>
                </Pressable>
              </View>
            )}
          </View>
          {!item?.isRead && <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />}
        </Pressable>
      </RevealView>
    );
  };

  return (
    <EditorialScreen
      kicker="Güncel akış"
      title="Bildirimler"
      scrollable={false}
      rightAction={
        <View style={styles.headerActions}>
          <Pressable
            onPress={() => router.push('/profile/notification-settings')}
            style={[styles.iconBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <Ionicons name="options-outline" size={18} color={colors.text} />
          </Pressable>
          <Pressable
            onPress={handleMarkAllRead}
            style={[styles.iconBtn, { backgroundColor: colors.accentLight, borderColor: colors.border }]}
          >
            <Ionicons name="checkmark-done-outline" size={18} color={colors.primary} />
          </Pressable>
          <Pressable
            onPress={handleClearAll}
            style={[styles.iconBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <Ionicons name="trash-outline" size={17} color={colors.textSecondary} />
          </Pressable>
        </View>
      }
    >
      <FlatList
        data={data?.items ?? []}
        keyExtractor={(item, index) => item?.id ?? `notification-${index}`}
        renderItem={renderItem}
        contentContainerStyle={{
          paddingHorizontal: 18,
          paddingTop: 4,
          paddingBottom: Math.max(insets.bottom + 24, 32),
        }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            {!male && (pregnancy as any)?.daysRemaining != null && (
              <View
                style={[
                  styles.countdown,
                  { backgroundColor: colors.card, borderColor: colors.floTeal + '44' },
                ]}
              >
                <View style={[styles.countDot, { backgroundColor: colors.floTeal }]} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.countdownTitle, { color: colors.text }]}>
                    Tahmini doğuma {(pregnancy as any).daysRemaining} gün
                  </Text>
                  <Text style={[styles.countdownSub, { color: colors.textMuted }]}>
                    Hatırlatmaları sağ üstteki ayarlar simgesinden yönetebilirsiniz
                  </Text>
                </View>
              </View>
            )}
            {!male && periodDays != null && (
              <View
                style={[
                  styles.countdown,
                  { backgroundColor: colors.card, borderColor: colors.primary + '38' },
                ]}
              >
                <View style={[styles.countDot, { backgroundColor: colors.primary }]} />
                <Text style={[styles.countdownTitle, { color: colors.text }]}>
                  Tahmini regl: {periodDays} gün sonra
                </Text>
              </View>
            )}
            {upcomingDates.map((d) => (
              <View
                key={d.id}
                style={[
                  styles.countdown,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                <Ionicons name="calendar-outline" size={16} color={colors.primary} />
                <Text style={[styles.countdownTitle, { color: colors.text }]}>
                  {d.title}: {d.daysUntil === 0 ? 'bugün' : `${d.daysUntil} gün kaldı`}
                </Text>
              </View>
            ))}
            <InsightsCard limit={2} />
          </View>
        }
        ListEmptyComponent={
          isLoading && !data ? (
            <ActivityIndicator style={{ marginTop: 32 }} color={colors.primary} />
          ) : (
            <EditorialEmptyState
              icon="notifications-outline"
              title="Her şey güncel"
              message="Yeni hatırlatma, partner mesajı veya topluluk etkileşimi olduğunda burada görünecek."
            />
          )
        }
      />
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  headerActions: {
    flexDirection: 'row',
    gap: 7,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBlock: {
    marginBottom: 12,
    gap: 8,
  },
  countdown: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
  },
  countDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  countdownTitle: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13.5,
  },
  countdownSub: {
    fontFamily: Fonts.sansRegular,
    fontSize: 11.5,
    marginTop: 2,
  },
  notifCard: {
    flexDirection: 'row',
    padding: 15,
    borderRadius: 20,
    marginBottom: 10,
    gap: 12,
    borderWidth: 1,
  },
  notifIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifTitle: {
    fontFamily: Fonts.sansBold,
    fontSize: 14,
    marginBottom: 2,
  },
  notifBody: {
    fontFamily: Fonts.sansRegular,
    fontSize: 13,
    lineHeight: 19,
  },
  notifTime: {
    fontFamily: Fonts.sansMedium,
    fontSize: 11,
    marginTop: 5,
  },
  unreadDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    marginTop: 5,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  actionBtnYes: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 12,
  },
  actionBtnNo: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  actionBtnText: {
    fontFamily: Fonts.sansBold,
    color: '#FFFFFF',
    fontSize: 12.5,
  },
});
