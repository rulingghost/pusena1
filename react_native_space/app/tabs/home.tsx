import React, { useState, useEffect } from 'react';
import {
  Alert,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@/src/theme/useTheme';
import { Colors } from '@/src/theme/colors';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import {
  useDashboardControllerGetDashboard,
  useNotificationsControllerUnreadCount,
  usePeriodControllerStart,
  useSettingsControllerGetSettings,
} from '@/src/api/generated/api';
import { LoadingScreen } from '@/src/components/LoadingScreen';
import { CycleDial } from '@/src/components/CycleDial';
import { LivingThemeBackdrop } from '@/src/components/LivingThemeBackdrop';
import {
  CelebrationBurst,
  RevealView,
  SpringButton,
  SpringCard,
  ThemePickerSheet,
  triggerHaptic,
} from '@/src/components/MotionKit';
import { useAuth } from '@/src/contexts/AuthContext';
import { ModuleTransition } from '@/src/components/ModuleTransition';
import { filterModulesForGender, isMaleUser } from '@/src/utils/gender';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { customFetch, getErrorMessage } from '@/src/api/customFetch';
import { localDateKey } from '@/src/utils/dateOnly';
import { useQueryClient } from '@tanstack/react-query';
import { resolveMediaUrl } from '@/src/utils/mediaUrl';

const DAILY_MOODS = [
  {
    id: 'calm',
    icon: 'leaf-outline' as const,
    label: 'Sakin',
    reply: 'Bu dinginlik kıymetli. Bugün kendine kısa bir çay molası ayırabilirsin.',
  },
  {
    id: 'energetic',
    icon: 'sunny-outline' as const,
    label: 'Enerjik',
    reply: 'Ritminde güzel bir açıklık var. Kısa bir yürüyüş veya sevdiğin bir plan bugüne yakışır.',
  },
  {
    id: 'happy',
    icon: 'happy-outline' as const,
    label: 'İyi',
    reply: 'Bu hali hatırlamak için duygu günlüğüne birkaç kelimelik küçük bir not bırakabilirsin.',
  },
  {
    id: 'sensitive',
    icon: 'water-outline' as const,
    label: 'Hassas',
    reply: 'Bugün kendine daha nazik davranmayı seçebilirsin. Yavaşlamak tamamen doğal.',
  },
  {
    id: 'tired',
    icon: 'cloudy-night-outline' as const,
    label: 'Yorgun',
    reply: 'Bedenin dinlenmek istiyor. Bol su, ılık bir duş ve erken bir uyku iyi gelecektir.',
  },
] as const;

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { colors, livingTheme } = useTheme();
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
  const [showThemeSheet, setShowThemeSheet] = useState(false);
  const [celebrateKey, setCelebrateKey] = useState(0);
  const [todayMood, setTodayMood] = useState<string | null>(null);
  const [careDays, setCareDays] = useState<number>(1);

  const { data: settingsData } = useSettingsControllerGetSettings();
  const activeModules = filterModulesForGender(settingsData?.activeModules ?? [], user?.gender);

  const MODULE_DEFS = [
    { id: 'period' as const, label: 'Döngü', icon: 'water-outline' as const },
    { id: 'pregnancy' as const, label: 'Gebelik', icon: 'leaf-outline' as const },
    { id: 'relationship' as const, label: 'İlişki', icon: 'heart-outline' as const },
  ];
  const visibleModules = MODULE_DEFS.filter((m) => activeModules.includes(m.id));

  const ATELIER_TOOLS = male
    ? [
        { title: 'Partner rehberi', sub: 'Döneme göre destek', image: AppImages.onboardPartner, route: '/story/partner-guide' },
        { title: 'Sevgi notları', sub: 'Küçük hatırlatmalar', image: AppImages.authWelcome, route: '/story/love-notes' },
        { title: 'Günün sorusu', sub: 'Birlikte yanıtla', image: AppImages.artWellnessTea, route: '/story/daily-questions' },
        { title: 'Nefes ritmi', sub: '2 dakikalık mola', image: AppImages.artMindfulCalm, route: '/profile/breathing' },
        { title: 'Uyku sesleri', sub: 'Rahatlatıcı sesler', image: AppImages.bgThemeMoonlight, route: '/pregnancy/sleep-sounds' },
      ]
    : [
        { title: 'Nefes ritmi', sub: 'Sakinleştirici mola', image: AppImages.artMindfulCalm, route: '/profile/breathing' },
        { title: 'Duygu günlüğü', sub: 'Kısa not & şükran', image: AppImages.authWelcome, route: '/profile/mood-journal' },
        { title: 'Döngü hareketi', sub: 'Evreye göre tempo', image: AppImages.artYogaFlow, route: '/profile/cycle-fitness' },
        { title: 'Uyku sesleri', sub: 'Çevrimdışı sesler', image: AppImages.bgThemeMoonlight, route: '/pregnancy/sleep-sounds' },
        { title: 'İlaç & vitamin', sub: 'Günlük hatırlatma', image: AppImages.artWellnessTea, route: '/profile/medications' },
      ];

  useEffect(() => {
    const todayKey = localDateKey();
    Promise.all([
      AsyncStorage.getItem(`pusena_mood_${todayKey}`),
      AsyncStorage.getItem('pusena_care_streak'),
    ])
      .then(([savedMood, savedStreak]) => {
        if (savedMood) setTodayMood(savedMood);
        if (savedStreak) {
          const parsed = parseInt(savedStreak, 10);
          if (!Number.isNaN(parsed) && parsed > 0) setCareDays(parsed);
        }
      })
      .catch(() => {});
  }, []);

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
    triggerHaptic('selection');
    setActiveModule(mod);
    await AsyncStorage.setItem('active_home_module', mod);
  };

  const handleSelectMood = async (moodId: string) => {
    const todayKey = localDateKey();
    const wasEmpty = !todayMood;
    setTodayMood(moodId);
    setCelebrateKey((k) => k + 1);
    try {
      await AsyncStorage.setItem(`pusena_mood_${todayKey}`, moodId);
      if (wasEmpty) {
        const lastStreakDate = await AsyncStorage.getItem('pusena_care_streak_date');
        if (lastStreakDate !== todayKey) {
          const nextDays = careDays + 1;
          setCareDays(nextDays);
          await AsyncStorage.setItem('pusena_care_streak', String(nextDays));
          await AsyncStorage.setItem('pusena_care_streak_date', todayKey);
        }
      }
    } catch {}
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
              setCelebrateKey((k) => k + 1);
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
            setCelebrateKey((k) => k + 1);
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
    triggerHaptic('light');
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
        : 'Sakin döngü günü';

  const cycleSubline = period
    ? `${currentCycleDay}. gün · ${cycleLength} günlük döngü`
    : 'Takibi başlatmak için dokun';

  const firstName = (user?.name || 'Merhaba').split(' ')[0];
  const currentWeek = Number(pregnancy?.currentWeek ?? 0);
  const pregnancyPct = Math.min(100, Math.max(0, Math.round((currentWeek / 40) * 100)));
  const activeMoodObj = DAILY_MOODS.find((m) => m.id === todayMood);

  const noteTitle = male
    ? 'İlişkiye küçük bir özen'
    : String(dailyTip?.title ?? 'Bedeninin ritmine küçük bir özen');
  const noteBody = male
    ? 'Bugün kısa bir teşekkür notu bırakmak veya partnerinin nasıl hissettiğini sormak ikinize de iyi gelir. Ortak sorular ve partner rehberi her zaman elinin altında.'
    : String(
        dailyTip?.content ??
          'Ilık bir bitki çayı, yeterli su ve kısa bir esneme döngü boyunca hem ruh halini hem enerjini yumuşakça dengeler.',
      );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LivingThemeBackdrop />
      <CelebrationBurst triggerKey={celebrateKey} />

      {/* Warm Editorial Top Bar */}
      <RevealView delay={20} style={[styles.topBar, { paddingTop: insets.top + 10 }]}>
        <Pressable
          style={[styles.avatarBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={() => {
            triggerHaptic('light');
            router.push('/tabs/profile');
          }}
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
            style={[styles.themePillBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => {
              triggerHaptic('selection');
              setShowThemeSheet(true);
            }}
            accessibilityLabel="Canlı temalar"
          >
            <Ionicons name={livingTheme.iconName} size={15} color={colors.primary} />
            <Text style={[styles.themePillText, { color: colors.text }]}>Tema</Text>
          </Pressable>

          <Pressable
            style={[styles.iconBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => {
              triggerHaptic('light');
              router.push('/notifications');
            }}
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
      </RevealView>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Module Switcher */}
        {visibleModules.length > 1 && (
          <RevealView delay={50}>
            <View
              style={[
                styles.segmentedBar,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              {visibleModules.map((mod) => {
                const active = activeModule === mod.id;
                return (
                  <Pressable
                    key={mod.id}
                    style={[
                      styles.segmentItem,
                      active && { backgroundColor: colors.primary },
                    ]}
                    onPress={() => switchModule(mod.id)}
                  >
                    <Ionicons
                      name={mod.icon}
                      size={14}
                      color={active ? '#FFFFFF' : colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.segmentLabel,
                        {
                          color: active ? '#FFFFFF' : colors.textSecondary,
                          fontFamily: active ? Fonts.sansBold : Fonts.sansMedium,
                        },
                      ]}
                    >
                      {mod.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </RevealView>
        )}

        {/* 7-Day Calm Calendar Strip */}
        {!male && (
          <RevealView delay={75} style={[styles.calendarStrip, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {calendarDays.map((item) => {
              const isSelected = selectedDayOffset === item.offset;
              return (
                <Pressable
                  key={item.offset}
                  style={[
                    styles.calendarDayCol,
                    isSelected && {
                      backgroundColor: colors.accentLight,
                      borderColor: colors.primary + '44',
                      borderWidth: 1,
                    },
                  ]}
                  onPress={() => {
                    triggerHaptic('selection');
                    setSelectedDayOffset(item.offset);
                  }}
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
                          borderWidth: 1.6,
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
          </RevealView>
        )}

        <ModuleTransition activeKey={activeModule} backgroundColor="transparent">
          {/* MODULE 1: DÖNGÜ */}
          {activeModule === 'period' && activeModules.includes('period') && (
            <View style={styles.sectionGap}>
              <RevealView
                delay={105}
                style={[styles.heroCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <View style={styles.heroArtHeader}>
                  <Image
                    source={isPeriodActive ? AppImages.onboardCycle : AppImages.artFertilityBloom}
                    style={styles.heroArtImg}
                    resizeMode="cover"
                  />
                  <LinearGradient
                    colors={['transparent', colors.card]}
                    start={{ x: 0.5, y: 0.12 }}
                    end={{ x: 0.5, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                </View>

                <View style={styles.heroInner}>
                  <CycleDial
                    currentCycleDay={currentCycleDay}
                    cycleLength={cycleLength}
                    periodLength={periodLength}
                    isPeriodActive={isPeriodActive}
                    kicker={fertilityLabel}
                    headline={periodHeroTitle}
                    subline={cycleSubline}
                  />

                  <View style={styles.dialLegend}>
                    <View style={[styles.legendChip, { backgroundColor: colors.inputBg }]}>
                      <View style={[styles.legendDot, { backgroundColor: colors.primary }]} />
                      <Text style={[styles.legendText, { color: colors.textSecondary }]}>Adet</Text>
                    </View>
                    <View style={[styles.legendChip, { backgroundColor: colors.inputBg }]}>
                      <View style={[styles.legendDot, { backgroundColor: colors.floTeal }]} />
                      <Text style={[styles.legendText, { color: colors.textSecondary }]}>Doğurgan dönem</Text>
                    </View>
                  </View>

                  <SpringButton
                    title={isPeriodActive ? 'Regl bitti olarak kaydet' : 'Regl başladı olarak kaydet'}
                    icon={isPeriodActive ? 'checkmark-circle-outline' : 'water-outline'}
                    color={isPeriodActive ? colors.floTeal : colors.primary}
                    lipColor={isPeriodActive ? '#2D5F53' : colors.primaryDark}
                    onPress={handleTogglePeriod}
                    loading={periodActionLoading || startPeriodMutation.isPending}
                    haptic="medium"
                    style={{ width: '100%' }}
                  />
                </View>
              </RevealView>

              {/* Quick Actions */}
              <View style={styles.quickRow}>
                <SpringCard
                  delay={140}
                  onPress={() => router.push('/period/symptoms')}
                  style={[styles.quickCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                >
                  <Image source={AppImages.artWellnessTea} style={styles.quickThumb} resizeMode="cover" />
                  <View style={styles.quickBody}>
                    <Text style={[styles.quickTitle, { color: colors.text }]}>Semptom ekle</Text>
                    <Text style={[styles.quickSub, { color: colors.textMuted }]}>Belirti ve su</Text>
                  </View>
                </SpringCard>

                <SpringCard
                  delay={170}
                  onPress={() => router.push('/period')}
                  style={[styles.quickCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                >
                  <Image source={AppImages.artMindfulCalm} style={styles.quickThumb} resizeMode="cover" />
                  <View style={styles.quickBody}>
                    <Text style={[styles.quickTitle, { color: colors.text }]}>Döngü takvimi</Text>
                    <Text style={[styles.quickSub, { color: colors.textMuted }]}>Aylık görünüm</Text>
                  </View>
                </SpringCard>
              </View>
            </View>
          )}

          {/* MODULE 2: GEBELİK */}
          {activeModule === 'pregnancy' && activeModules.includes('pregnancy') && (
            <View style={styles.sectionGap}>
              <RevealView
                delay={105}
                style={[styles.heroCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <View style={styles.heroArtHeader}>
                  <Image source={AppImages.onboardPregnancy} style={styles.heroArtImg} resizeMode="cover" />
                  <LinearGradient
                    colors={['transparent', colors.card]}
                    start={{ x: 0.5, y: 0.12 }}
                    end={{ x: 0.5, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                </View>

                <View style={styles.heroInner}>
                  <Text style={[styles.moduleKicker, { color: Colors.pregnancy }]}>
                    {pregnancy?.currentWeek ? `${String(pregnancy.currentWeek)}. hafta` : 'Gebelik takibi'}
                  </Text>
                  <Text style={[styles.serifNumber, { color: colors.text }]}>
                    {String(pregnancy?.daysRemaining ?? '—')} gün
                  </Text>
                  <Text style={[styles.heroSubcopy, { color: colors.textSecondary }]}>
                    {pregnancy?.babyName
                      ? `${pregnancy.babyName} için tahmini doğuma kalan`
                      : 'Tahmini doğuma kalan süre'}
                  </Text>

                  <View style={[styles.progressTrack, { backgroundColor: colors.inputBg }]}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${pregnancyPct}%`, backgroundColor: Colors.pregnancy },
                      ]}
                    />
                  </View>

                  <SpringButton
                    title="Gebelik rehberini aç"
                    icon="leaf-outline"
                    color={Colors.pregnancy}
                    lipColor="#9E6225"
                    onPress={() => router.push('/pregnancy')}
                    style={{ width: '100%' }}
                  />
                </View>
              </RevealView>

              <View style={styles.quickRow}>
                <SpringCard
                  delay={140}
                  onPress={() => router.push('/pregnancy/kick-counter')}
                  style={[styles.quickCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                >
                  <Image source={AppImages.artYogaFlow} style={styles.quickThumb} resizeMode="cover" />
                  <View style={styles.quickBody}>
                    <Text style={[styles.quickTitle, { color: colors.text }]}>Tekme sayacı</Text>
                    <Text style={[styles.quickSub, { color: colors.textMuted }]}>Hareket kaydı</Text>
                  </View>
                </SpringCard>

                <SpringCard
                  delay={170}
                  onPress={() => router.push('/pregnancy/contraction-timer')}
                  style={[styles.quickCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                >
                  <Image source={AppImages.artMindfulCalm} style={styles.quickThumb} resizeMode="cover" />
                  <View style={styles.quickBody}>
                    <Text style={[styles.quickTitle, { color: colors.text }]}>Kasılma sayacı</Text>
                    <Text style={[styles.quickSub, { color: colors.textMuted }]}>Süre ve aralık</Text>
                  </View>
                </SpringCard>
              </View>
            </View>
          )}

          {/* MODULE 3: İLİŞKİ */}
          {activeModule === 'relationship' && activeModules.includes('relationship') && (
            <View style={styles.sectionGap}>
              <RevealView
                delay={105}
                style={[styles.heroCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <View style={styles.heroArtHeader}>
                  <Image source={AppImages.onboardPartner} style={styles.heroArtImg} resizeMode="cover" />
                  <LinearGradient
                    colors={['transparent', colors.card]}
                    start={{ x: 0.5, y: 0.12 }}
                    end={{ x: 0.5, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                </View>

                <View style={styles.heroInner}>
                  <Text style={[styles.moduleKicker, { color: colors.relationship }]}>Birliktelik</Text>
                  <Text style={[styles.serifNumber, { color: colors.text }]}>
                    {String(relationship?.daysTogether ?? 0)} gün
                  </Text>
                  <Text style={[styles.heroSubcopy, { color: colors.textSecondary }]}>
                    {relationship?.daysUntilAnniversary != null
                      ? `Yıldönümüne ${relationship.daysUntilAnniversary} gün kaldı`
                      : 'Özel günlerinizi birlikte takip edebilirsiniz'}
                  </Text>

                  <SpringButton
                    title="Partner alanına git"
                    icon="heart-outline"
                    onPress={() => router.push('/tabs/story')}
                    style={{ width: '100%' }}
                  />
                </View>
              </RevealView>

              <View style={styles.quickRow}>
                <SpringCard
                  delay={140}
                  onPress={() => router.push('/story/couple-chat')}
                  style={[styles.quickCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                >
                  <Image source={AppImages.onboardPartner} style={styles.quickThumb} resizeMode="cover" />
                  <View style={styles.quickBody}>
                    <Text style={[styles.quickTitle, { color: colors.text }]}>Çift sohbeti</Text>
                    <Text style={[styles.quickSub, { color: colors.textMuted }]}>Özel mesajlar</Text>
                  </View>
                </SpringCard>

                <SpringCard
                  delay={170}
                  onPress={() => router.push('/story/partner-guide')}
                  style={[styles.quickCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                >
                  <Image source={AppImages.authWelcome} style={styles.quickThumb} resizeMode="cover" />
                  <View style={styles.quickBody}>
                    <Text style={[styles.quickTitle, { color: colors.text }]}>Partner rehberi</Text>
                    <Text style={[styles.quickSub, { color: colors.textMuted }]}>Destek önerileri</Text>
                  </View>
                </SpringCard>
              </View>
            </View>
          )}
        </ModuleTransition>

        {/* Editorial Daily Check-in */}
        <RevealView
          delay={180}
          style={[styles.moodCard, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <View style={styles.moodHeader}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.moodTitle, { color: colors.text }]}>Bugün nasıl hissediyorsun?</Text>
              <Text style={[styles.moodSub, { color: colors.textMuted }]}>
                {careDays} günlük takip kaydı
              </Text>
            </View>
            <Pressable
              onPress={() => {
                triggerHaptic('selection');
                router.push('/profile/mood-journal');
              }}
              hitSlop={8}
            >
              <Text style={[styles.moodLink, { color: colors.primary }]}>Günlük</Text>
            </Pressable>
          </View>

          <View style={styles.moodRow}>
            {DAILY_MOODS.map((m) => {
              const selected = todayMood === m.id;
              return (
                <Pressable
                  key={m.id}
                  onPress={() => handleSelectMood(m.id)}
                  style={[
                    styles.moodChip,
                    {
                      backgroundColor: selected ? colors.primary : colors.inputBg,
                      borderColor: selected ? colors.primaryDark : colors.border,
                    },
                  ]}
                >
                  <Ionicons
                    name={m.icon}
                    size={19}
                    color={selected ? '#FFFFFF' : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.moodChipText,
                      {
                        color: selected ? '#FFFFFF' : colors.textSecondary,
                        fontFamily: selected ? Fonts.sansBold : Fonts.sansMedium,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {m.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {activeMoodObj && (
            <RevealView delay={0}>
              <View style={[styles.moodReplyBox, { backgroundColor: colors.accentLight }]}>
                <Text style={[styles.moodReplyText, { color: colors.text }]}>
                  {activeMoodObj.reply}
                </Text>
              </View>
            </RevealView>
          )}
        </RevealView>

        {/* Horizontal Illustrated Atelier Strip (links previously orphaned wellness tools) */}
        <RevealView delay={205} style={styles.atelierWrap}>
          <View style={styles.atelierHeader}>
            <Text style={[styles.atelierTitle, { color: colors.text }]}>
              {male ? 'Sakin anlar ve rehber' : 'Özbakım ve araçlar'}
            </Text>
            <Pressable
              onPress={() => {
                triggerHaptic('selection');
                router.push('/tabs/profile');
              }}
              hitSlop={8}
            >
              <Text style={[styles.atelierAll, { color: colors.primary }]}>Tümü</Text>
            </Pressable>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.atelierScroll}
          >
            {ATELIER_TOOLS.map((tool, idx) => (
              <SpringCard
                key={tool.route}
                delay={210 + idx * 35}
                onPress={() => router.push(tool.route as any)}
                style={[styles.atelierCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <Image source={tool.image} style={styles.atelierImg} resizeMode="cover" />
                <View style={styles.atelierBody}>
                  <Text style={[styles.atelierCardTitle, { color: colors.text }]} numberOfLines={1}>
                    {tool.title}
                  </Text>
                  <Text style={[styles.atelierCardSub, { color: colors.textMuted }]} numberOfLines={1}>
                    {tool.sub}
                  </Text>
                </View>
              </SpringCard>
            ))}
          </ScrollView>
        </RevealView>

        {/* Editorial Daily Note */}
        <RevealView delay={230}>
          <View style={[styles.noteCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.noteHeaderRow}>
              <Text style={[styles.noteKicker, { color: colors.primary }]}>Günün notu</Text>
              <Pressable
                onPress={() => {
                  triggerHaptic('light');
                  router.push('/tabs/messages');
                }}
                style={styles.askRow}
                hitSlop={8}
              >
                <Ionicons name="chatbubble-ellipses-outline" size={14} color={colors.primary} />
                <Text style={[styles.askText, { color: colors.primary }]}>Asistana sor</Text>
              </Pressable>
            </View>

            <Text style={[styles.noteTitle, { color: colors.text }]}>{noteTitle}</Text>
            <Text style={[styles.noteBody, { color: colors.textSecondary }]}>{noteBody}</Text>
          </View>
        </RevealView>

        <View style={{ height: 112 }} />
      </ScrollView>

      <ThemePickerSheet
        visible={showThemeSheet}
        onClose={() => setShowThemeSheet(false)}
        onSelectTheme={() => setCelebrateKey((k) => k + 1)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingBottom: 12,
    gap: 10,
  },
  avatarBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: 42, height: 42 },
  avatarInitial: { fontFamily: Fonts.serifSemiBold, fontSize: 17 },
  topBarCenter: { flex: 1 },
  dateText: { fontFamily: Fonts.sansMedium, fontSize: 11.5, textTransform: 'capitalize' },
  greeting: { fontFamily: Fonts.serifSemiBold, fontSize: 20, letterSpacing: -0.2, marginTop: 1 },
  topBarRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  themePillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 38,
    paddingHorizontal: 12,
    borderRadius: 19,
    borderWidth: 1,
  },
  themePillText: { fontFamily: Fonts.sansSemiBold, fontSize: 12.5 },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  unreadBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  unreadBadgeText: { fontFamily: Fonts.sansBold, fontSize: 9.5, color: '#FFFFFF' },
  scrollContent: { paddingHorizontal: 18, paddingTop: 4 },
  segmentedBar: {
    flexDirection: 'row',
    borderRadius: 16,
    borderWidth: 1,
    padding: 4,
    marginBottom: 14,
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: 12,
  },
  segmentLabel: { fontSize: 13 },
  calendarStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 16,
  },
  calendarDayCol: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 6,
    borderRadius: 14,
  },
  calDayName: { fontFamily: Fonts.sansSemiBold, fontSize: 11, marginBottom: 5 },
  calDayBubble: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calDayNum: { fontFamily: Fonts.sansBold, fontSize: 13.5 },
  calDotSlot: { height: 8, justifyContent: 'center', marginTop: 3 },
  calDot: { width: 5, height: 5, borderRadius: 2.5 },
  sectionGap: { gap: 14 },
  heroCard: {
    borderRadius: 26,
    borderWidth: 1,
    overflow: 'hidden',
  },
  heroArtHeader: { height: 82, width: '100%', overflow: 'hidden' },
  heroArtImg: { width: '100%', height: '100%', opacity: 0.85 },
  heroInner: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    marginTop: -24,
    alignItems: 'center',
  },
  dialLegend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginTop: 12,
    marginBottom: 18,
  },
  legendChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
  },
  legendDot: { width: 7.5, height: 7.5, borderRadius: 4 },
  legendText: { fontFamily: Fonts.sansMedium, fontSize: 12 },
  quickRow: { flexDirection: 'row', gap: 12 },
  quickCard: {
    flex: 1,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  quickThumb: { width: '100%', height: 78 },
  quickBody: { padding: 12 },
  quickTitle: { fontFamily: Fonts.sansBold, fontSize: 13.5 },
  quickSub: { fontFamily: Fonts.sansRegular, fontSize: 12, marginTop: 2 },
  moodCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    gap: 12,
    marginTop: 16,
  },
  moodHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  moodTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 17.5 },
  moodSub: { fontFamily: Fonts.sansRegular, fontSize: 12, marginTop: 1 },
  moodLink: { fontFamily: Fonts.sansSemiBold, fontSize: 13 },
  moodRow: { flexDirection: 'row', gap: 6 },
  moodChip: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 2,
    borderRadius: 14,
    borderWidth: 1,
    gap: 4,
  },
  moodChipText: { fontSize: 11 },
  moodReplyBox: { borderRadius: 14, paddingHorizontal: 13, paddingVertical: 10 },
  moodReplyText: { fontFamily: Fonts.sansMedium, fontSize: 13, lineHeight: 19 },
  atelierWrap: { marginTop: 18 },
  atelierHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  atelierTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 19 },
  atelierAll: { fontFamily: Fonts.sansSemiBold, fontSize: 13 },
  atelierScroll: { gap: 11, paddingRight: 8 },
  atelierCard: {
    width: 148,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  atelierImg: { width: '100%', height: 84 },
  atelierBody: { padding: 11 },
  atelierCardTitle: { fontFamily: Fonts.sansBold, fontSize: 13 },
  atelierCardSub: { fontFamily: Fonts.sansRegular, fontSize: 11.5, marginTop: 2 },
  moduleKicker: {
    fontFamily: Fonts.sansBold,
    fontSize: 11.5,
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginTop: 16,
    marginBottom: 6,
  },
  serifNumber: { fontFamily: Fonts.serifSemiBold, fontSize: 38, letterSpacing: -0.5 },
  heroSubcopy: {
    fontFamily: Fonts.sansRegular,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 16,
  },
  progressTrack: {
    width: '100%',
    height: 9,
    borderRadius: 5,
    overflow: 'hidden',
    marginBottom: 18,
  },
  progressFill: { height: '100%', borderRadius: 5 },
  noteCard: {
    marginTop: 18,
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
  },
  noteHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  noteKicker: {
    fontFamily: Fonts.sansBold,
    fontSize: 11,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
  },
  askRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  askText: { fontFamily: Fonts.sansSemiBold, fontSize: 12.5 },
  noteTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 18, marginBottom: 6 },
  noteBody: { fontFamily: Fonts.sansRegular, fontSize: 14, lineHeight: 21 },
});
