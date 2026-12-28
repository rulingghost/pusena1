import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  RefreshControl,
  Alert,
  Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Colors } from '@/src/theme/colors';
import { Fonts } from '@/src/theme/typography';
import {
  useDashboardControllerGetDashboard,
  useNotificationsControllerUnreadCount,
  usePeriodControllerStart,
  useSettingsControllerGetSettings,
} from '@/src/api/generated/api';
import { LoadingScreen } from '@/src/components/LoadingScreen';
import { CycleDial } from '@/src/components/CycleDial';
import { useAuth } from '@/src/contexts/AuthContext';
import { ModuleTransition } from '@/src/components/ModuleTransition';
import { filterModulesForGender, isMaleUser } from '@/src/utils/gender';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { customFetch, getErrorMessage } from '@/src/api/customFetch';
import { localDateKey } from '@/src/utils/dateOnly';
import { useQueryClient } from '@tanstack/react-query';
import { resolveMediaUrl } from '@/src/utils/mediaUrl';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const { user } = useAuth();
  const male = isMaleUser(user);
  const { data, isLoading, refetch } = useDashboardControllerGetDashboard();
  const { data: unreadData } = useNotificationsControllerUnreadCount();
  const startPeriodMutation = usePeriodControllerStart();
  const queryClient = useQueryClient();

  const [refreshing, setRefreshing] = useState(false);
  const [selectedDayOffset, setSelectedDayOffset] = useState(0);
  const [activeModule, setActiveModule] = useState<'period' | 'pregnancy' | 'relationship'>(
    male ? 'relationship' : 'period',
  );
  const [periodActionLoading, setPeriodActionLoading] = useState(false);

  const { data: settingsData } = useSettingsControllerGetSettings();
  const activeModules = filterModulesForGender(settingsData?.activeModules ?? [], user?.gender);

  const MODULE_DEFS = [
    { id: 'period' as const, label: 'Döngü', icon: 'ellipse-outline' as const },
    { id: 'pregnancy' as const, label: 'Gebelik', icon: 'leaf-outline' as const },
    { id: 'relationship' as const, label: 'İlişki', icon: 'heart-outline' as const },
  ];
  const visibleModules = MODULE_DEFS.filter((m) => activeModules.includes(m.id));

  useEffect(() => {
    if (!activeModules.length) return;
    AsyncStorage.getItem('active_home_module').then((mod) => {
      if (mod && activeModules.includes(mod)) {
        setActiveModule(mod as 'period' | 'pregnancy' | 'relationship');
      } else {
        const first =
          activeModules.includes('relationship') && male
            ? 'relationship'
            : activeModules.includes('period')
              ? 'period'
              : (activeModules[0] as 'period' | 'pregnancy' | 'relationship');
        setActiveModule(first);
      }
    });
  }, [activeModules.join(',')]);

  const switchModule = async (mod: 'period' | 'pregnancy' | 'relationship') => {
    if (!activeModules.includes(mod)) return;
    setActiveModule(mod);
    await AsyncStorage.setItem('active_home_module', mod);
  };

  const handleTogglePeriod = async () => {
    if (!period) {
      Alert.alert('Regl takibi henüz kurulu değil', 'Regl takibini başlatmak için önce kurulum yapın.', [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Kuruluma git', onPress: () => router.push('/setup/period') },
      ]);
      return;
    }

    const todayStr = localDateKey();
    const actionDate = await AsyncStorage.getItem('last_period_action_date');
    const actionType = await AsyncStorage.getItem('last_period_action_type');

    if (isPeriodActive) {
      const isSameDayStart = (actionDate === todayStr && actionType === 'started') || currentCycleDay <= 1;
      const warningTitle = isSameDayStart ? 'Aynı gün regl bitişi' : 'Regl dönemini bitir';
      const warningMessage = isSameDayStart
        ? 'Adet kanamanızın bugün başladığını kaydetmiştiniz. Normal bir adet kanaması genellikle 3 ila 7 gün sürer.\n\nİlk günde bittiğini onaylamak istiyor musunuz?'
        : 'Adet kanamanızın bugün bittiğini onaylamak istiyor musunuz?';

      Alert.alert(warningTitle, warningMessage, [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Evet, bitti',
          style: isSameDayStart ? 'destructive' : 'default',
          onPress: async () => {
            setPeriodActionLoading(true);
            try {
              await customFetch('/api/period/end', {
                method: 'POST',
                body: JSON.stringify({ date: todayStr }),
              });
              await AsyncStorage.setItem('last_period_action_date', todayStr);
              await AsyncStorage.setItem('last_period_action_type', 'ended');
              await AsyncStorage.removeItem('last_period_start_date');
              Alert.alert('Kaydedildi', 'Adet dönemi tamamlandı olarak işaretlendi.');
              await queryClient.invalidateQueries({ queryKey: ['/api/dashboard'] });
              await queryClient.invalidateQueries({ queryKey: ['/api/period'] });
              await refetch();
            } catch (e) {
              Alert.alert('Hata', getErrorMessage(e, 'İşlem kaydedilemedi.'));
            } finally {
              setPeriodActionLoading(false);
            }
          },
        },
      ]);
      return;
    }

    const isSameDayEnd = actionDate === todayStr && actionType === 'ended';
    const startTitle = isSameDayEnd ? 'Aynı gün yeniden başlatma' : 'Regl başladı';
    const startMessage = isSameDayEnd
      ? 'Bugün adetinizin bittiğini kaydetmiştiniz. Yeniden başlangıç kaydetmek döngünüzü günceller. Onaylıyor musunuz?'
      : 'Adet döneminizin bugün başladığını kaydetmek istiyor musunuz?';

    Alert.alert(startTitle, startMessage, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Evet, başladı',
        onPress: async () => {
          setPeriodActionLoading(true);
          try {
            await startPeriodMutation.mutateAsync({ data: { date: todayStr } });
            await AsyncStorage.setItem('last_period_action_date', todayStr);
            await AsyncStorage.setItem('last_period_action_type', 'started');
            await AsyncStorage.setItem('last_period_start_date', todayStr);
            Alert.alert('Kaydedildi', 'Adet dönemi bugün başladı olarak işlendi.');
            await queryClient.invalidateQueries({ queryKey: ['/api/dashboard'] });
            await queryClient.invalidateQueries({ queryKey: ['/api/period'] });
            await refetch();
          } catch (e) {
            Alert.alert('Hata', getErrorMessage(e, 'İşlem kaydedilemedi.'));
          } finally {
            setPeriodActionLoading(false);
          }
        },
      },
    ]);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  if (isLoading && !data) return <LoadingScreen />;

  const pregnancy = data?.pregnancy as Record<string, unknown> | null;
  const period = data?.period as Record<string, unknown> | null;
  const relationship = data?.relationship as Record<string, unknown> | null;
  const dailyTip = data?.dailyTip as Record<string, unknown> | null;
  const unreadCount = unreadData?.count ?? 0;

  const isPeriodActive = Boolean(period?.isPeriodActive);
  const currentCycleDay = Number(period?.currentCycleDay ?? 1);
  const cycleLength = Number(period?.cycleLength ?? 28);
  const periodLength = Number(period?.periodLength ?? 5);
  const daysUntilOvulation = Number(period?.daysUntilOvulation ?? 0);

  const dashboardCalendar = (period?.calendarDays as Array<{ date: string; type: string }> | undefined) ?? [];
  const dayNames = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

  const calendarDays =
    dashboardCalendar.length > 0
      ? dashboardCalendar.map((item, idx) => {
          const offset = idx - 3;
          const key = String(item.date).slice(0, 10);
          const parts = key.split('-').map(Number);
          const d = parts.length === 3 ? new Date(parts[0], parts[1] - 1, parts[2]) : new Date(item.date);
          return {
            offset,
            dayNum: d.getDate(),
            dayName: dayNames[d.getDay()],
            isToday: offset === 0,
            isPeriod: item.type === 'period',
            isFertile: item.type === 'fertile' || item.type === 'ovulation',
          };
        })
      : [-3, -2, -1, 0, 1, 2, 3].map((offset) => {
          const d = new Date();
          d.setDate(d.getDate() + offset);
          return {
            offset,
            dayNum: d.getDate(),
            dayName: dayNames[d.getDay()],
            isToday: offset === 0,
            isPeriod: false,
            isFertile: false,
          };
        });

  const formattedDate = new Date().toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    weekday: 'long',
  });

  const periodHeroTitle = isPeriodActive
    ? `Regl ${currentCycleDay}. gün`
    : daysUntilOvulation > 0
      ? `Ovülasyona\n${daysUntilOvulation} gün`
      : `Döngü ${currentCycleDay}. gün`;

  const fertilityLabel = isPeriodActive
    ? 'Adet dönemi'
    : daysUntilOvulation <= 3
      ? 'Yüksek doğurganlık'
      : daysUntilOvulation <= 7
        ? 'Doğurgan pencere yakın'
        : 'Düşük doğurganlık';

  const cycleSubline = period
    ? `${currentCycleDay}. gün · ${cycleLength} günlük döngü`
    : 'Takibi başlatmak için dokun';

  const firstName = (user?.name || 'Merhaba').split(' ')[0];
  const currentWeek = Number(pregnancy?.currentWeek ?? 0);
  const pregnancyPct = Math.min(100, Math.max(0, Math.round((currentWeek / 40) * 100)));

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Editorial Top Bar */}
      <View style={[styles.topBar, { paddingTop: insets.top + 10 }]}>
        <Pressable
          style={[styles.avatarBtn, { backgroundColor: colors.accentLight, borderColor: colors.border }]}
          onPress={() => router.push('/tabs/profile')}
        >
          {user?.avatarUrl ? (
            <Image source={{ uri: resolveMediaUrl(user.avatarUrl) }} style={styles.avatarImg} />
          ) : (
            <Text style={[styles.avatarInitial, { color: colors.primary }]}>
              {firstName.slice(0, 1).toUpperCase()}
            </Text>
          )}
        </Pressable>

        <View style={styles.topBarCenter}>
          <Text style={[styles.dateText, { color: colors.textMuted }]}>{formattedDate}</Text>
          <Text style={[styles.greeting, { color: colors.text }]} numberOfLines={1}>
            Merhaba, {firstName}
          </Text>
        </View>

        <View style={styles.topBarRight}>
          <Pressable
            style={[styles.iconBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => router.push('/tabs/messages')}
            accessibilityLabel="Asistan"
          >
            <Ionicons name="chatbubble-outline" size={18} color={colors.text} />
          </Pressable>
          <Pressable
            style={[styles.iconBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => router.push('/notifications')}
            accessibilityLabel="Bildirimler"
          >
            <Ionicons name="notifications-outline" size={18} color={colors.text} />
            {unreadCount > 0 && (
              <View style={[styles.unreadBadge, { backgroundColor: colors.primary }]}>
                <Text style={styles.unreadBadgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
              </View>
            )}
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Sleek Segmented Module Switcher */}
        {visibleModules.length > 1 && (
          <View
            style={[
              styles.segmentedBar,
              { backgroundColor: isDark ? colors.inputBg : '#EFE8E1', borderColor: colors.border },
            ]}
          >
            {visibleModules.map((mod) => {
              const active = activeModule === mod.id;
              return (
                <Pressable
                  key={mod.id}
                  style={[
                    styles.segmentItem,
                    active && [
                      styles.segmentItemActive,
                      { backgroundColor: colors.card, borderColor: colors.border },
                    ],
                  ]}
                  onPress={() => switchModule(mod.id)}
                >
                  <Text
                    style={[
                      styles.segmentLabel,
                      { color: active ? colors.text : colors.textSecondary },
                      active && { fontFamily: Fonts.sansSemiBold },
                    ]}
                  >
                    {mod.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* 7-Day Calm Calendar Strip */}
        {!male && (
          <View style={styles.calendarStrip}>
            {calendarDays.map((item) => {
              const isSelected = selectedDayOffset === item.offset;
              return (
                <Pressable
                  key={item.offset}
                  style={[
                    styles.calendarDayCol,
                    isSelected && {
                      backgroundColor: colors.card,
                      borderColor: colors.border,
                      borderWidth: 1,
                    },
                  ]}
                  onPress={() => setSelectedDayOffset(item.offset)}
                >
                  <Text
                    style={[
                      styles.calDayName,
                      { color: item.isToday ? colors.primary : colors.textMuted },
                    ]}
                  >
                    {item.dayName}
                  </Text>

                  <View
                    style={[
                      styles.calDayBubble,
                      item.isPeriod && { backgroundColor: colors.primary },
                      item.isToday &&
                        !item.isPeriod && {
                          borderWidth: 1.5,
                          borderColor: colors.primary,
                        },
                    ]}
                  >
                    <Text
                      style={[
                        styles.calDayNum,
                        item.isPeriod
                          ? { color: '#FFFFFF' }
                          : item.isFertile
                            ? { color: colors.floTeal }
                            : { color: colors.text },
                      ]}
                    >
                      {item.dayNum}
                    </Text>
                  </View>

                  <View style={styles.calDotSlot}>
                    {item.isPeriod ? (
                      <View style={[styles.calDot, { backgroundColor: colors.primary }]} />
                    ) : item.isFertile ? (
                      <View style={[styles.calDot, { backgroundColor: colors.floTeal }]} />
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}

        <ModuleTransition activeKey={activeModule} backgroundColor={colors.background}>
          {/* MODULE 1: DÖNGÜ */}
          {activeModule === 'period' && activeModules.includes('period') && (
            <View style={styles.sectionGap}>
              <View style={[styles.heroCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <CycleDial
                  currentCycleDay={currentCycleDay}
                  cycleLength={cycleLength}
                  periodLength={periodLength}
                  isPeriodActive={isPeriodActive}
                  kicker={fertilityLabel}
                  headline={periodHeroTitle}
                  subline={cycleSubline}
                />

                {/* Legend */}
                <View style={styles.dialLegend}>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: colors.primary }]} />
                    <Text style={[styles.legendText, { color: colors.textSecondary }]}>Adet</Text>
                  </View>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: colors.floTeal }]} />
                    <Text style={[styles.legendText, { color: colors.textSecondary }]}>Doğurgan dönem</Text>
                  </View>
                </View>

                <Pressable
                  style={({ pressed }) => [
                    styles.primaryActionBtn,
                    {
                      backgroundColor: isPeriodActive ? colors.floTeal : colors.primary,
                      opacity: pressed || periodActionLoading ? 0.88 : 1,
                    },
                  ]}
                  onPress={handleTogglePeriod}
                  disabled={periodActionLoading || startPeriodMutation.isPending}
                >
                  <Text style={styles.primaryActionText}>
                    {isPeriodActive ? 'Regl bitti olarak kaydet' : 'Regl başladı olarak kaydet'}
                  </Text>
                </Pressable>
              </View>

              {/* Quick Actions */}
              <View style={styles.quickRow}>
                <Pressable
                  style={({ pressed }) => [
                    styles.quickCard,
                    { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.86 : 1 },
                  ]}
                  onPress={() => router.push('/period/symptoms')}
                >
                  <View style={[styles.quickIconWrap, { backgroundColor: colors.inputBg }]}>
                    <Ionicons name="add-circle-outline" size={20} color={colors.primary} />
                  </View>
                  <Text style={[styles.quickTitle, { color: colors.text }]}>Semptom ekle</Text>
                  <Text style={[styles.quickSub, { color: colors.textMuted }]}>Bugünkü belirtiler</Text>
                </Pressable>

                <Pressable
                  style={({ pressed }) => [
                    styles.quickCard,
                    { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.86 : 1 },
                  ]}
                  onPress={() => router.push('/period')}
                >
                  <View style={[styles.quickIconWrap, { backgroundColor: colors.inputBg }]}>
                    <Ionicons name="calendar-outline" size={20} color={colors.floTeal} />
                  </View>
                  <Text style={[styles.quickTitle, { color: colors.text }]}>Döngü takvimi</Text>
                  <Text style={[styles.quickSub, { color: colors.textMuted }]}>Aylık görünüm</Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* MODULE 2: GEBELİK */}
          {activeModule === 'pregnancy' && activeModules.includes('pregnancy') && (
            <View style={styles.sectionGap}>
              <View style={[styles.heroCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.moduleKicker, { color: Colors.pregnancy }]}>
                  {pregnancy?.currentWeek ? `${String(pregnancy.currentWeek)}. HAFTA` : 'GEBELİK TAKİBİ'}
                </Text>
                <Text style={[styles.serifNumber, { color: colors.text }]}>
                  {String(pregnancy?.daysRemaining ?? '—')} gün
                </Text>
                <Text style={[styles.heroSubcopy, { color: colors.textSecondary }]}>
                  {pregnancy?.babyName ? `${pregnancy.babyName} için tahmini doğuma kalan` : 'Tahmini doğuma kalan süre'}
                </Text>

                <View style={[styles.progressTrack, { backgroundColor: colors.inputBg }]}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${pregnancyPct}%`, backgroundColor: Colors.pregnancy },
                    ]}
                  />
                </View>

                <Pressable
                  style={({ pressed }) => [
                    styles.primaryActionBtn,
                    { backgroundColor: Colors.pregnancy, opacity: pressed ? 0.88 : 1 },
                  ]}
                  onPress={() => router.push('/pregnancy')}
                >
                  <Text style={styles.primaryActionText}>Gebelik rehberini aç</Text>
                </Pressable>
              </View>

              <View style={styles.quickRow}>
                <Pressable
                  style={[styles.quickCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={() => router.push('/pregnancy/kick-counter')}
                >
                  <View style={[styles.quickIconWrap, { backgroundColor: colors.inputBg }]}>
                    <Ionicons name="footsteps-outline" size={20} color={colors.primary} />
                  </View>
                  <Text style={[styles.quickTitle, { color: colors.text }]}>Tekme sayacı</Text>
                  <Text style={[styles.quickSub, { color: colors.textMuted }]}>Hareket takibi</Text>
                </Pressable>

                <Pressable
                  style={[styles.quickCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={() => router.push('/pregnancy/contraction-timer')}
                >
                  <View style={[styles.quickIconWrap, { backgroundColor: colors.inputBg }]}>
                    <Ionicons name="timer-outline" size={20} color={Colors.pregnancy} />
                  </View>
                  <Text style={[styles.quickTitle, { color: colors.text }]}>Kasılma sayacı</Text>
                  <Text style={[styles.quickSub, { color: colors.textMuted }]}>Süre ve aralık</Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* MODULE 3: İLİŞKİ */}
          {activeModule === 'relationship' && activeModules.includes('relationship') && (
            <View style={styles.sectionGap}>
              <View style={[styles.heroCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.moduleKicker, { color: colors.relationship }]}>BİRLİKTELİK</Text>
                <Text style={[styles.serifNumber, { color: colors.text }]}>
                  {String(relationship?.daysTogether ?? 0)} gün
                </Text>
                <Text style={[styles.heroSubcopy, { color: colors.textSecondary }]}>
                  {relationship?.daysUntilAnniversary != null
                    ? `Yıldönümüne ${relationship.daysUntilAnniversary} gün kaldı`
                    : 'Özel günlerinizi birlikte takip edebilirsiniz'}
                </Text>

                <Pressable
                  style={({ pressed }) => [
                    styles.primaryActionBtn,
                    { backgroundColor: colors.relationship, opacity: pressed ? 0.88 : 1 },
                  ]}
                  onPress={() => router.push('/tabs/story')}
                >
                  <Text style={styles.primaryActionText}>Partner alanına git</Text>
                </Pressable>
              </View>

              <View style={styles.quickRow}>
                <Pressable
                  style={[styles.quickCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={() => router.push('/story/couple-chat')}
                >
                  <View style={[styles.quickIconWrap, { backgroundColor: colors.inputBg }]}>
                    <Ionicons name="chatbubble-ellipses-outline" size={20} color={colors.relationship} />
                  </View>
                  <Text style={[styles.quickTitle, { color: colors.text }]}>Çift sohbeti</Text>
                  <Text style={[styles.quickSub, { color: colors.textMuted }]}>Özel mesajlar</Text>
                </Pressable>

                <Pressable
                  style={[styles.quickCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={() => router.push('/tabs/story')}
                >
                  <View style={[styles.quickIconWrap, { backgroundColor: colors.inputBg }]}>
                    <Ionicons name="link-outline" size={20} color={colors.floTeal} />
                  </View>
                  <Text style={[styles.quickTitle, { color: colors.text }]}>Eşleşme kodu</Text>
                  <Text style={[styles.quickSub, { color: colors.textMuted }]}>Partner bağlantısı</Text>
                </Pressable>
              </View>
            </View>
          )}
        </ModuleTransition>

        {/* Editorial Daily Note Card */}
        {dailyTip && (
          <View
            style={[
              styles.noteCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderLeftColor: colors.primary,
              },
            ]}
          >
            <Text style={[styles.noteKicker, { color: colors.textMuted }]}>GÜNÜN NOTU</Text>
            <Text style={[styles.noteTitle, { color: colors.text }]}>
              {String(dailyTip?.title ?? 'Günün sağlık ipucu')}
            </Text>
            <Text style={[styles.noteBody, { color: colors.textSecondary }]}>
              {String(dailyTip?.content ?? 'Yeterli su, düzenli uyku ve kısa yürüyüşler döngü boyunca bedenin en güvenilir desteğidir.')}
            </Text>
          </View>
        )}

        <View style={{ height: 28 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  avatarBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: 40, height: 40 },
  avatarInitial: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 16,
  },
  topBarCenter: { flex: 1, marginLeft: 12 },
  dateText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 11.5,
    textTransform: 'capitalize',
  },
  greeting: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 20,
    letterSpacing: -0.2,
    marginTop: 1,
  },
  topBarRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    borderRadius: 9,
    minWidth: 17,
    height: 17,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  unreadBadgeText: {
    fontFamily: Fonts.sansBold,
    color: '#FFFFFF',
    fontSize: 9,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  segmentedBar: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 4,
    marginBottom: 16,
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  segmentItemActive: {},
  segmentLabel: {
    fontFamily: Fonts.sansMedium,
    fontSize: 13,
  },
  calendarStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  calendarDayCol: {
    alignItems: 'center',
    paddingVertical: 7,
    paddingHorizontal: 6,
    borderRadius: 14,
    minWidth: 44,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  calDayName: {
    fontFamily: Fonts.sansMedium,
    fontSize: 10.5,
    marginBottom: 6,
  },
  calDayBubble: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calDayNum: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
  },
  calDotSlot: {
    height: 7,
    marginTop: 4,
    justifyContent: 'center',
  },
  calDot: {
    width: 4.5,
    height: 4.5,
    borderRadius: 3,
  },
  sectionGap: { gap: 14 },
  heroCard: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 20,
    borderRadius: 24,
    borderWidth: 1,
  },
  dialLegend: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 20,
    marginTop: 14,
    marginBottom: 18,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
  },
  moduleKicker: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11,
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  serifNumber: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 36,
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  heroSubcopy: {
    fontFamily: Fonts.sansRegular,
    fontSize: 13.5,
    lineHeight: 20,
    marginBottom: 18,
  },
  progressTrack: {
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 18,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  primaryActionBtn: {
    height: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryActionText: {
    fontFamily: Fonts.sansSemiBold,
    color: '#FFFFFF',
    fontSize: 14.5,
    letterSpacing: 0.1,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 12,
  },
  quickCard: {
    flex: 1,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
  },
  quickIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  quickTitle: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 14,
    marginBottom: 2,
  },
  quickSub: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12,
  },
  noteCard: {
    padding: 18,
    borderRadius: 18,
    borderWidth: 1,
    borderLeftWidth: 3.5,
    marginTop: 14,
  },
  noteKicker: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 10.5,
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  noteTitle: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 16,
    marginBottom: 6,
  },
  noteBody: {
    fontFamily: Fonts.sansRegular,
    fontSize: 13.5,
    lineHeight: 20,
  },
});
