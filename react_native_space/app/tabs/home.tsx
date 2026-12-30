import React, { useState, useEffect } from 'react';
import {
  Alert,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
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
  ThemeTransitionEffect,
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
import { computeCycleDayInsight, buildCycleTimelineDays } from '@/src/utils/cycleCalculator';
import { getEmbossedSlab, getRaisedMedallion, getRecessedWell } from '@/src/theme/embossed';
import { getWellnessData, setWellnessData } from '@/src/utils/wellnessStorage';

const DAILY_MOODS = [
  { id: 'calm', icon: 'leaf-outline' as const, label: 'Sakin', fullName: 'Sakin ve dingin' },
  { id: 'energetic', icon: 'flash-outline' as const, label: 'Enerjik', fullName: 'Enerjik ve canlı' },
  { id: 'happy', icon: 'sunny-outline' as const, label: 'Huzurlu', fullName: 'Huzurlu ve mutlu' },
  { id: 'sensitive', icon: 'rose-outline' as const, label: 'Hassas', fullName: 'Duygusal ve hassas' },
  { id: 'tired', icon: 'moon-outline' as const, label: 'Yorgun', fullName: 'Yorgun ve dinlenmeye ihtiyaç duyan' },
] as const;

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { colors, isDark, livingTheme, livingThemeId } = useTheme();
  const router = useRouter();
  const { user } = useAuth();
  const male = isMaleUser(user);
  const { data, isLoading, isError, refetch } = useDashboardControllerGetDashboard();
  const { data: unreadData } = useNotificationsControllerUnreadCount();
  const startPeriodMutation = usePeriodControllerStart();
  const queryClient = useQueryClient();

  const timelineScrollRef = React.useRef<ScrollView>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDayOffset, setSelectedDayOffset] = useState(0);
  const [activeModule, setActiveModule] = useState<'period' | 'pregnancy' | 'relationship'>(
    male ? 'relationship' : 'period',
  );
  const [periodActionLoading, setPeriodActionLoading] = useState(false);
  const [showThemeSheet, setShowThemeSheet] = useState(false);
  const [celebrateKey, setCelebrateKey] = useState(0);
  const [themeTransitionKey, setThemeTransitionKey] = useState(0);
  const [todayMood, setTodayMood] = useState<string | null>(null);
  const [dailyNoteText, setDailyNoteText] = useState('');
  const [noteSavedToast, setNoteSavedToast] = useState(false);
  const [careDays, setCareDays] = useState<number>(1);

  const { data: settingsData } = useSettingsControllerGetSettings();
  const activeModules = filterModulesForGender(settingsData?.activeModules ?? [], user?.gender);

  const MODULE_DEFS = [
    { id: 'period' as const, label: 'Döngü', icon: 'calendar-clear-outline' as const },
    { id: 'pregnancy' as const, label: 'Gebelik', icon: 'sparkles-outline' as const },
    { id: 'relationship' as const, label: 'İlişki', icon: 'people-outline' as const },
  ];
  const visibleModules = MODULE_DEFS.filter((m) => activeModules.includes(m.id));
  const resolvedModule = activeModules.includes(activeModule)
    ? activeModule
    : (activeModules[0] as 'period' | 'pregnancy' | 'relationship');

  const ATELIER_TOOLS = male
    ? [
        { title: 'Partner rehberi', sub: 'Döneme göre destek', image: AppImages.artSymptomsJournal, route: '/story/partner-guide' },
        { title: 'Nefes seansı', sub: '2 dakikalık denge', image: AppImages.artBreathingZen, route: '/profile/breathing' },
        { title: 'Günlük aktivite', sub: 'Adım ve hareket', image: AppImages.artActivityWalk, route: '/profile/activity' },
        { title: 'Duygu günlüğü', sub: 'Not & şükran', image: AppImages.artMoodGratitude, route: '/profile/mood-journal' },
        { title: 'İlaç & vitamin', sub: 'Düzenli takip', image: AppImages.artMedicationsCare, route: '/profile/medications' },
      ]
    : [
        { title: 'Nefes seansı', sub: 'Sakinleştirici mola', image: AppImages.artBreathingZen, route: '/profile/breathing' },
        { title: 'Döngü hareketi', sub: 'Bugünkü evrene özel', image: AppImages.artYogaFlow, route: '/profile/cycle-fitness' },
        { title: 'Kegel egzersizi', sub: 'Pelvik taban rehberi', image: AppImages.artKegelPelvic, route: '/profile/kegel' },
        { title: 'Günlük aktivite', sub: 'Canlı adım sayacı', image: AppImages.artActivityWalk, route: '/profile/activity' },
        { title: 'İlaç & vitamin', sub: 'Günlük hatırlatma', image: AppImages.artMedicationsCare, route: '/profile/medications' },
      ];

  useEffect(() => {
    const todayKey = localDateKey();
    Promise.all([
      AsyncStorage.getItem(`pusena_mood_${todayKey}`),
      AsyncStorage.getItem(`pusena_quick_note_${todayKey}`),
      AsyncStorage.getItem('pusena_care_streak'),
    ])
      .then(([savedMood, savedNote, savedStreak]) => {
        if (savedMood) setTodayMood(savedMood);
        if (savedNote) setDailyNoteText(savedNote);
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
  }, [activeModules.join(','), male]);

  const switchModule = async (mod: 'period' | 'pregnancy' | 'relationship') => {
    if (!activeModules.includes(mod)) return;
    triggerHaptic('selection');
    setActiveModule(mod);
    await AsyncStorage.setItem('active_home_module', mod);
  };

  const bumpCareStreakIfNeeded = async () => {
    const todayKey = localDateKey();
    const lastStreakDate = await AsyncStorage.getItem('pusena_care_streak_date');
    if (lastStreakDate !== todayKey) {
      const nextDays = careDays + 1;
      setCareDays(nextDays);
      await AsyncStorage.setItem('pusena_care_streak', String(nextDays));
      await AsyncStorage.setItem('pusena_care_streak_date', todayKey);
    }
  };

  const handleSelectMood = async (moodId: string) => {
    triggerHaptic('selection');
    const todayKey = localDateKey();
    setTodayMood(moodId);
    try {
      await AsyncStorage.setItem(`pusena_mood_${todayKey}`, moodId);
      await bumpCareStreakIfNeeded();
    } catch {}
  };

  const handleSaveDailyNote = async () => {
    const trimmed = dailyNoteText.trim();
    if (!trimmed) {
      Alert.alert('Not boş', 'Kaydetmeden önce bugüne dair kısa bir not yazabilirsin.');
      return;
    }
    triggerHaptic('success');
    const todayKey = localDateKey();
    const moodObj = DAILY_MOODS.find((m) => m.id === todayMood) ?? DAILY_MOODS[0];

    try {
      await AsyncStorage.setItem(`pusena_quick_note_${todayKey}`, trimmed);
      const existing = (await getWellnessData<any[]>('mood_journal', user?.id)) ?? [];
      const newEntry = {
        id: `home-${Date.now()}`,
        moodEmoji: moodObj.icon,
        moodName: moodObj.fullName,
        gratitudeText: trimmed,
        notes: '',
        date: new Date().toLocaleDateString('tr-TR', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        }),
        createdAt: new Date().toISOString(),
      };
      await setWellnessData('mood_journal', [newEntry, ...existing], user?.id);
      await bumpCareStreakIfNeeded();
      setNoteSavedToast(true);
      setTimeout(() => setNoteSavedToast(false), 2400);
    } catch {
      Alert.alert('Hata', 'Not kaydedilemedi, tekrar dene.');
    }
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
              setSelectedDayOffset(0);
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
            setSelectedDayOffset(0);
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

  const [bootWaitExpired, setBootWaitExpired] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setBootWaitExpired(true), 900);
    return () => clearTimeout(t);
  }, []);

  if (isLoading && !data && !isError && !bootWaitExpired) return <LoadingScreen />;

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

  const cycleInsight = period
    ? computeCycleDayInsight({
        cycleDay: currentCycleDay,
        cycleLength,
        periodLength,
        isPeriodActive,
      })
    : null;

  const timelineDays = !male
    ? buildCycleTimelineDays({
        currentCycleDay: period ? currentCycleDay : 1,
        cycleLength,
        periodLength,
        isPeriodActive: period ? isPeriodActive : false,
        rangeBefore: 3,
        rangeAfter: 30,
      })
    : [];

  const selectedDayItem =
    timelineDays.find((d) => d.offset === selectedDayOffset) ??
    timelineDays.find((d) => d.offset === 0) ??
    null;

  const jumpToOffset = (offset: number) => {
    triggerHaptic('selection');
    setSelectedDayOffset(offset);
    const idx = timelineDays.findIndex((d) => d.offset === offset);
    if (idx >= 0 && timelineScrollRef.current) {
      const targetX = Math.max(0, idx * 58 - 96);
      timelineScrollRef.current.scrollTo({ x: targetX, animated: true });
    }
  };

  const nextPeriodEndDay = timelineDays.find((d) => d.offset >= 0 && d.milestoneType === 'period_end');
  const nextOvulationDay = timelineDays.find((d) => d.offset >= 0 && d.milestoneType === 'ovulation_peak');
  const nextPeriodStartDay = timelineDays.find((d) => d.offset > 0 && d.milestoneType === 'period_start');

  const activePreviewInsight = selectedDayItem?.insight ?? cycleInsight;
  const previewCycleDay = selectedDayItem ? selectedDayItem.insight.cycleDay : currentCycleDay;
  const previewIsPeriod = selectedDayItem ? selectedDayItem.isPeriod : isPeriodActive;

  const formattedDate = new Date().toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    weekday: 'short',
  });

  const periodHeroTitle = selectedDayItem && selectedDayItem.offset !== 0
    ? selectedDayItem.isPeriod
      ? `Regl ${previewCycleDay}. gün`
      : selectedDayItem.isOvulationPeak
        ? 'Yumurtlama\nZirvesi'
        : `Döngü ${previewCycleDay}. gün`
    : isPeriodActive
      ? `Regl ${currentCycleDay}. gün`
      : daysUntilOvulation > 0
        ? `Ovülasyona\n${daysUntilOvulation} gün`
        : `Döngü ${currentCycleDay}. gün`;

  const fertilityLabel = activePreviewInsight
    ? `${activePreviewInsight.phaseShortTitle} · %${activePreviewInsight.conceptionPercent} olasılık`
    : isPeriodActive
      ? 'Adet dönemi'
      : 'Döngü takibi';

  const cycleSubline = period
    ? selectedDayItem && selectedDayItem.offset !== 0
      ? `${selectedDayItem.dayNum} ${selectedDayItem.monthShort} · ${selectedDayItem.relativeLabel}`
      : `${currentCycleDay}. gün · ${cycleLength} günlük döngü`
    : 'Takibi başlatmak için dokun';

  const firstName = (user?.name || 'Hoş geldin').trim().split(/\s+/)[0];
  const currentWeek = Number(pregnancy?.currentWeek ?? 0);
  const pregnancyPct = Math.min(100, Math.max(0, Math.round((currentWeek / 40) * 100)));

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
      <ThemeTransitionEffect themeId={livingThemeId} triggerKey={themeTransitionKey} />

      {/* Crisp iOS / HyperOS Top Bar — Full Name Always Fits */}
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
          <Text style={[styles.dateText, { color: colors.textMuted }]} numberOfLines={1}>
            Merhaba · {formattedDate}
          </Text>
          <Text
            style={[styles.greeting, { color: colors.text }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.74}
          >
            {firstName}
          </Text>
        </View>

        <View style={styles.topBarRight}>
          <Pressable
            style={[styles.iconBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => {
              triggerHaptic('selection');
              setShowThemeSheet(true);
            }}
            accessibilityLabel="Canlı temalar"
          >
            <Ionicons name={livingTheme.iconName} size={18} color={colors.primary} />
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
        keyboardShouldPersistTaps="handled"
      >
        {isError && !data && (
          <RevealView delay={25} style={[styles.retryBanner, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.retryTitle, { color: colors.text }]}>Veriler yenilenemedi</Text>
              <Text style={[styles.retrySub, { color: colors.textMuted }]}>
                İnternet bağlantını kontrol edip tekrar deneyebilirsin.
              </Text>
            </View>
            <Pressable
              onPress={() => refetch()}
              style={[styles.retryBtn, { backgroundColor: colors.primary }]}
            >
              <Text style={styles.retryBtnText}>Yenile</Text>
            </Pressable>
          </RevealView>
        )}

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
                const active = resolvedModule === mod.id;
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

        {/* Embossed 3D Predictive 34-Day Cycle Timeline & Day Forecast */}
        {!male && timelineDays.length > 0 && (
          <RevealView delay={75} style={[styles.timelineSlab, getEmbossedSlab(colors, isDark, 26)]}>
            <View style={styles.timelineTopRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.timelineKicker, { color: colors.primary }]}>
                  TAHMİNİ DÖNGÜ TAKVİMİ
                </Text>
                <Text style={[styles.timelineTitle, { color: colors.text }]} numberOfLines={2}>
                  Günlere dokun, ileriki günleri gör
                </Text>
              </View>
              {selectedDayOffset !== 0 && (
                <Pressable
                  onPress={() => jumpToOffset(0)}
                  style={[
                    styles.backTodayPill,
                    { backgroundColor: colors.primary, borderBottomColor: colors.primaryDark },
                  ]}
                >
                  <Ionicons name="today-outline" size={12} color="#FFFFFF" />
                  <Text style={styles.backTodayText}>Bugüne dön</Text>
                </Pressable>
              )}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.milestoneChipsRow}
            >
              <Pressable
                onPress={() => jumpToOffset(0)}
                style={[
                  styles.milestoneChip,
                  selectedDayOffset === 0
                    ? { backgroundColor: colors.primary, borderBottomColor: colors.primaryDark }
                    : getRecessedWell(colors, isDark, false, 999),
                ]}
              >
                <Text
                  style={[
                    styles.milestoneChipText,
                    { color: selectedDayOffset === 0 ? '#FFFFFF' : colors.textSecondary },
                  ]}
                >
                  Bugün
                </Text>
              </Pressable>
              {nextPeriodEndDay && (
                <Pressable
                  onPress={() => jumpToOffset(nextPeriodEndDay.offset)}
                  style={[
                    styles.milestoneChip,
                    selectedDayOffset === nextPeriodEndDay.offset
                      ? { backgroundColor: colors.primary, borderBottomColor: colors.primaryDark }
                      : getRecessedWell(colors, isDark, false, 999),
                  ]}
                >
                  <Ionicons
                    name="checkmark-done-outline"
                    size={12}
                    color={selectedDayOffset === nextPeriodEndDay.offset ? '#FFFFFF' : colors.primary}
                  />
                  <Text
                    style={[
                      styles.milestoneChipText,
                      {
                        color:
                          selectedDayOffset === nextPeriodEndDay.offset
                            ? '#FFFFFF'
                            : colors.textSecondary,
                      },
                    ]}
                  >
                    Regl bitişi · {nextPeriodEndDay.dayNum} {nextPeriodEndDay.monthShort}
                  </Text>
                </Pressable>
              )}
              {nextOvulationDay && (
                <Pressable
                  onPress={() => jumpToOffset(nextOvulationDay.offset)}
                  style={[
                    styles.milestoneChip,
                    selectedDayOffset === nextOvulationDay.offset
                      ? { backgroundColor: colors.floTeal, borderBottomColor: '#2D5F53' }
                      : getRecessedWell(colors, isDark, false, 999),
                  ]}
                >
                  <Ionicons
                    name="sparkles-outline"
                    size={12}
                    color={selectedDayOffset === nextOvulationDay.offset ? '#FFFFFF' : colors.floTeal}
                  />
                  <Text
                    style={[
                      styles.milestoneChipText,
                      {
                        color:
                          selectedDayOffset === nextOvulationDay.offset
                            ? '#FFFFFF'
                            : colors.textSecondary,
                      },
                    ]}
                  >
                    En doğurgan · {nextOvulationDay.dayNum} {nextOvulationDay.monthShort}
                  </Text>
                </Pressable>
              )}
              {nextPeriodStartDay && (
                <Pressable
                  onPress={() => jumpToOffset(nextPeriodStartDay.offset)}
                  style={[
                    styles.milestoneChip,
                    selectedDayOffset === nextPeriodStartDay.offset
                      ? { backgroundColor: colors.primary, borderBottomColor: colors.primaryDark }
                      : getRecessedWell(colors, isDark, false, 999),
                  ]}
                >
                  <Ionicons
                    name="water-outline"
                    size={12}
                    color={selectedDayOffset === nextPeriodStartDay.offset ? '#FFFFFF' : colors.primary}
                  />
                  <Text
                    style={[
                      styles.milestoneChipText,
                      {
                        color:
                          selectedDayOffset === nextPeriodStartDay.offset
                            ? '#FFFFFF'
                            : colors.textSecondary,
                      },
                    ]}
                  >
                    Tahmini regl · {nextPeriodStartDay.dayNum} {nextPeriodStartDay.monthShort}
                  </Text>
                </Pressable>
              )}
            </ScrollView>

            <ScrollView
              ref={timelineScrollRef}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.timelineScrollContent}
            >
              {timelineDays.map((item) => {
                const isSelected = selectedDayOffset === item.offset;
                const badgeTone = item.isPeriod
                  ? colors.primary
                  : item.isOvulationPeak || item.isFertile
                    ? colors.floTeal
                    : colors.accent;

                return (
                  <Pressable
                    key={item.dateKey}
                    style={[
                      styles.timelineDayCard,
                      isSelected
                        ? {
                            backgroundColor:
                              item.isFertile || item.isOvulationPeak
                                ? colors.floTealLight
                                : colors.accentLight,
                            borderTopWidth: 1.5,
                            borderBottomWidth: 3.5,
                            borderTopColor: '#FFFFFF',
                            borderBottomColor: badgeTone,
                            borderLeftWidth: 1,
                            borderRightWidth: 1,
                            borderLeftColor: badgeTone + '40',
                            borderRightColor: badgeTone + '40',
                          }
                        : { backgroundColor: 'transparent', borderWidth: 1, borderColor: 'transparent' },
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
                      {item.isToday ? 'Bug' : item.dayName}
                    </Text>

                    <View
                      style={[
                        styles.calDayBubble,
                        item.isPeriod && {
                          backgroundColor: colors.primary,
                          borderBottomWidth: 2,
                          borderBottomColor: colors.primaryDark,
                        },
                        item.isOvulationPeak &&
                          !item.isPeriod && {
                            backgroundColor: colors.floTeal,
                            borderBottomWidth: 2,
                            borderBottomColor: '#2D5F53',
                          },
                        item.isFertile &&
                          !item.isOvulationPeak &&
                          !item.isPeriod && {
                            backgroundColor: colors.floTealLight,
                            borderWidth: 1.5,
                            borderColor: colors.floTeal,
                          },
                        item.isToday &&
                          !item.isPeriod &&
                          !item.isOvulationPeak && {
                            borderWidth: 2,
                            borderColor: colors.primary,
                          },
                      ]}
                    >
                      <Text
                        style={[
                          styles.calDayNum,
                          item.isPeriod || item.isOvulationPeak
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
                      {item.isOvulationPeak ? (
                        <Ionicons name="star" size={9} color={colors.floTeal} />
                      ) : item.milestoneType === 'period_end' ? (
                        <View style={[styles.calDot, { backgroundColor: colors.primary }]} />
                      ) : item.milestoneType === 'period_start' ? (
                        <View style={[styles.calDot, { backgroundColor: colors.primaryDark }]} />
                      ) : item.isFertile ? (
                        <View style={[styles.calDot, { backgroundColor: colors.floTeal }]} />
                      ) : item.milestoneType === 'pms_window' ? (
                        <View style={[styles.calDot, { backgroundColor: colors.warning }]} />
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>

            {selectedDayItem && (
              <View style={[styles.forecastWell, getRecessedWell(colors, isDark, false, 20)]}>
                <View style={styles.forecastHeadRow}>
                  <View
                    style={getRaisedMedallion(
                      colors,
                      isDark,
                      34,
                      selectedDayItem.isPeriod
                        ? colors.primary
                        : selectedDayItem.isFertile || selectedDayItem.isOvulationPeak
                          ? colors.floTeal
                          : colors.accent,
                    )}
                  >
                    <Ionicons
                      name={
                        selectedDayItem.isPeriod
                          ? 'water-outline'
                          : selectedDayItem.isOvulationPeak
                            ? 'star-outline'
                            : selectedDayItem.isFertile
                              ? 'flower-outline'
                              : 'calendar-outline'
                      }
                      size={16}
                      color="#FFFFFF"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.forecastDateLine, { color: colors.textMuted }]} numberOfLines={2}>
                      {selectedDayItem.fullDateTr} · {selectedDayItem.relativeLabel}
                    </Text>
                    <Text style={[styles.forecastMilestone, { color: colors.text }]}>
                      {selectedDayItem.milestoneTitle}
                    </Text>
                  </View>
                </View>

                <View style={styles.forecastStatsRow}>
                  <View style={[styles.forecastStatBox, { backgroundColor: isDark ? colors.cardElevated : '#FFFFFF' }]}>
                    <Text style={[styles.forecastStatLabel, { color: colors.textMuted }]}>Döngü günü</Text>
                    <Text style={[styles.forecastStatVal, { color: colors.text }]}>
                      {selectedDayItem.insight.cycleDay}. gün
                    </Text>
                  </View>
                  <View style={[styles.forecastStatBox, { backgroundColor: isDark ? colors.cardElevated : '#FFFFFF' }]}>
                    <Text style={[styles.forecastStatLabel, { color: colors.textMuted }]}>Evre</Text>
                    <Text
                      style={[styles.forecastStatVal, { color: colors.text }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.78}
                    >
                      {selectedDayItem.insight.phaseShortTitle}
                    </Text>
                  </View>
                  <View style={[styles.forecastStatBox, { backgroundColor: isDark ? colors.cardElevated : '#FFFFFF' }]}>
                    <Text style={[styles.forecastStatLabel, { color: colors.textMuted }]}>Gebe kalma</Text>
                    <Text
                      style={[
                        styles.forecastStatVal,
                        {
                          color:
                            selectedDayItem.isOvulationPeak || selectedDayItem.isFertile
                              ? colors.floTeal
                              : colors.primary,
                        },
                      ]}
                    >
                      ~%{selectedDayItem.insight.conceptionPercent}
                    </Text>
                  </View>
                </View>

                <Text style={[styles.forecastBody, { color: colors.textSecondary }]}>
                  {selectedDayItem.insight.chanceExplanation}
                </Text>
                <Text style={[styles.forecastTip, { color: colors.primary }]}>
                  Hormon notu: {selectedDayItem.insight.hormoneSummary} · {selectedDayItem.insight.bodyCareTip}
                </Text>
              </View>
            )}
          </RevealView>
        )}

        <ModuleTransition activeKey={resolvedModule} backgroundColor="transparent">
          {/* MODULE 1: DÖNGÜ */}
          {resolvedModule === 'period' && activeModules.includes('period') && (
            <View style={styles.sectionGap}>
              <RevealView
                delay={105}
                style={[styles.heroCard, getEmbossedSlab(colors, isDark, 28)]}
              >
                <View style={styles.heroArtHeader}>
                  <Image
                    source={previewIsPeriod ? AppImages.onboardCycle : AppImages.artPeriodCalendar}
                    style={styles.heroArtImg}
                    resizeMode="cover"
                  />
                  <LinearGradient
                    colors={['transparent', isDark ? colors.card : colors.cardElevated]}
                    start={{ x: 0.5, y: 0.12 }}
                    end={{ x: 0.5, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                </View>

                <View style={styles.heroInner}>
                  <CycleDial
                    currentCycleDay={previewCycleDay}
                    cycleLength={cycleLength}
                    periodLength={periodLength}
                    isPeriodActive={previewIsPeriod}
                    kicker={fertilityLabel}
                    headline={periodHeroTitle}
                    subline={cycleSubline}
                    conceptionPercent={activePreviewInsight?.conceptionPercent}
                  />

                  {activePreviewInsight && (
                    <Pressable
                      onPress={() => {
                        triggerHaptic('selection');
                        router.push('/period');
                      }}
                      style={[
                        styles.conceptionPillRow,
                        getRecessedWell(colors, isDark, false, 16),
                      ]}
                    >
                      <View
                        style={[
                          styles.conceptionDot,
                          {
                            backgroundColor:
                              activePreviewInsight.chanceTier === 'peak' ||
                              activePreviewInsight.chanceTier === 'high'
                                ? colors.floTeal
                                : colors.primary,
                          },
                        ]}
                      />
                      <Text style={[styles.conceptionPillText, { color: colors.text }]} numberOfLines={2}>
                        {selectedDayOffset === 0 ? 'Bugün' : `${selectedDayItem?.dayNum} ${selectedDayItem?.monthShort}`} gebe kalma şansı:{' '}
                        <Text style={{ fontFamily: Fonts.sansBold, color: colors.primary }}>
                          ~%{activePreviewInsight.conceptionPercent} ({activePreviewInsight.chanceLabel})
                        </Text>
                      </Text>
                      <Ionicons name="chevron-forward" size={14} color={colors.textMuted} />
                    </Pressable>
                  )}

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
                    title={
                      isPeriodActive
                        ? 'Bugün regl bitti olarak kaydet'
                        : 'Bugün regl başladı olarak kaydet'
                    }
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

              <View style={styles.quickRow}>
                <SpringCard
                  delay={140}
                  onPress={() => router.push('/period/symptoms')}
                  style={[styles.quickCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                >
                  <View style={getRaisedMedallion(colors, isDark, 38, colors.accentLight)}>
                    <Ionicons name="pulse-outline" size={19} color={colors.primary} />
                  </View>
                  <View style={styles.quickBody}>
                    <Text style={[styles.quickTitle, { color: colors.text }]}>Semptom ekle</Text>
                    <Text style={[styles.quickSub, { color: colors.textMuted }]}>Belirti ve su</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                </SpringCard>

                <SpringCard
                  delay={170}
                  onPress={() => router.push('/period')}
                  style={[styles.quickCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                >
                  <View style={[styles.quickIconBox, { backgroundColor: colors.floTealLight }]}>
                    <Ionicons name="pie-chart-outline" size={20} color={colors.floTeal} />
                  </View>
                  <View style={styles.quickBody}>
                    <Text style={[styles.quickTitle, { color: colors.text }]}>Döngü detayı</Text>
                    <Text style={[styles.quickSub, { color: colors.textMuted }]}>Takvim & oranlar</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                </SpringCard>
              </View>
            </View>
          )}

          {/* MODULE 2: GEBELİK */}
          {resolvedModule === 'pregnancy' && activeModules.includes('pregnancy') && (
            <View style={styles.sectionGap}>
              <RevealView
                delay={105}
                style={[styles.heroCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <LinearGradient
                  colors={[Colors.pregnancy + '2E', colors.card]}
                  start={{ x: 0.5, y: 0 }}
                  end={{ x: 0.5, y: 1 }}
                  style={styles.heroArtHeader}
                />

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
                  <View style={[styles.quickIconBox, { backgroundColor: colors.accentLight }]}>
                    <Ionicons name="footsteps-outline" size={20} color={colors.primary} />
                  </View>
                  <View style={styles.quickBody}>
                    <Text style={[styles.quickTitle, { color: colors.text }]}>Tekme sayacı</Text>
                    <Text style={[styles.quickSub, { color: colors.textMuted }]}>Hareket kaydı</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                </SpringCard>

                <SpringCard
                  delay={170}
                  onPress={() => router.push('/pregnancy/contraction-timer')}
                  style={[styles.quickCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                >
                  <View style={[styles.quickIconBox, { backgroundColor: colors.floTealLight }]}>
                    <Ionicons name="timer-outline" size={20} color={colors.floTeal} />
                  </View>
                  <View style={styles.quickBody}>
                    <Text style={[styles.quickTitle, { color: colors.text }]}>Kasılma sayacı</Text>
                    <Text style={[styles.quickSub, { color: colors.textMuted }]}>Süre ve aralık</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                </SpringCard>
              </View>
            </View>
          )}

          {/* MODULE 3: İLİŞKİ */}
          {resolvedModule === 'relationship' && activeModules.includes('relationship') && (
            <View style={styles.sectionGap}>
              <RevealView
                delay={105}
                style={[styles.heroCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <LinearGradient
                  colors={[colors.primary + '2A', colors.card]}
                  start={{ x: 0.5, y: 0 }}
                  end={{ x: 0.5, y: 1 }}
                  style={styles.heroArtHeader}
                />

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
                  <View style={[styles.quickIconBox, { backgroundColor: colors.accentLight }]}>
                    <Ionicons name="chatbubbles-outline" size={20} color={colors.primary} />
                  </View>
                  <View style={styles.quickBody}>
                    <Text style={[styles.quickTitle, { color: colors.text }]}>Çift sohbeti</Text>
                    <Text style={[styles.quickSub, { color: colors.textMuted }]}>Özel mesajlar</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                </SpringCard>

                <SpringCard
                  delay={170}
                  onPress={() => router.push('/story/partner-guide')}
                  style={[styles.quickCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                >
                  <View style={[styles.quickIconBox, { backgroundColor: colors.floTealLight }]}>
                    <Ionicons name="compass-outline" size={20} color={colors.floTeal} />
                  </View>
                  <View style={styles.quickBody}>
                    <Text style={[styles.quickTitle, { color: colors.text }]}>Partner rehberi</Text>
                    <Text style={[styles.quickSub, { color: colors.textMuted }]}>Destek önerileri</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                </SpringCard>
              </View>
            </View>
          )}
        </ModuleTransition>

        {/* Bugüne Not Ekle + Nasıl Hissediyorsun? (No unsolicited info box below!) */}
        <RevealView
          delay={180}
          style={[styles.moodCard, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <View style={styles.moodHeader}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.moodTitle, { color: colors.text }]}>Bugüne not ekle</Text>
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
              <Text style={[styles.moodLink, { color: colors.primary }]}>Günlüğüm</Text>
            </Pressable>
          </View>

          <View style={[styles.quickNoteRow, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
            <TextInput
              style={[styles.quickNoteInput, { color: colors.text }]}
              placeholder="Bugün aklından geçenleri kısaca yaz..."
              placeholderTextColor={colors.textMuted}
              value={dailyNoteText}
              onChangeText={setDailyNoteText}
              multiline
              maxLength={240}
            />
            <Pressable
              onPress={handleSaveDailyNote}
              style={[
                styles.quickNoteSaveBtn,
                { backgroundColor: noteSavedToast ? colors.floTeal : colors.primary },
              ]}
            >
              <Ionicons
                name={noteSavedToast ? 'checkmark' : 'arrow-up'}
                size={16}
                color="#FFFFFF"
              />
            </Pressable>
          </View>

          {noteSavedToast && (
            <Text style={[styles.savedHint, { color: colors.floTeal }]}>
              Notun duygu günlüğüne kaydedildi.
            </Text>
          )}

          <Text style={[styles.feelingPrompt, { color: colors.textSecondary }]}>
            Nasıl hissediyorsun?
          </Text>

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
                    adjustsFontSizeToFit
                    minimumFontScale={0.82}
                  >
                    {m.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </RevealView>

        {/* Horizontal Illustrated Atelier Strip */}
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
                  <Text style={[styles.atelierCardTitle, { color: colors.text }]} numberOfLines={2}>
                    {tool.title}
                  </Text>
                  <Text style={[styles.atelierCardSub, { color: colors.textMuted }]} numberOfLines={2}>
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
        onSelectTheme={() => setThemeTransitionKey((k) => k + 1)}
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
  topBarCenter: { flex: 1, minWidth: 0 },
  dateText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 11.5,
    includeFontPadding: false,
  },
  greeting: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 22,
    letterSpacing: -0.2,
    marginTop: 1,
    includeFontPadding: false,
  },
  topBarRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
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
  retryBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 14,
  },
  retryTitle: { fontFamily: Fonts.sansBold, fontSize: 14 },
  retrySub: { fontFamily: Fonts.sansRegular, fontSize: 12, marginTop: 2 },
  retryBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12 },
  retryBtnText: { fontFamily: Fonts.sansBold, fontSize: 12.5, color: '#FFFFFF' },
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
  timelineSlab: {
    padding: 14,
    marginBottom: 16,
    gap: 11,
  },
  timelineTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 2,
  },
  timelineKicker: {
    fontFamily: Fonts.sansBold,
    fontSize: 9.8,
    letterSpacing: 0.9,
  },
  timelineTitle: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 16.5,
    marginTop: 1,
  },
  backTodayPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderBottomWidth: 2.5,
  },
  backTodayText: {
    fontFamily: Fonts.sansBold,
    fontSize: 11,
    color: '#FFFFFF',
  },
  milestoneChipsRow: {
    gap: 7,
    paddingVertical: 1,
  },
  milestoneChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderBottomWidth: 2,
  },
  milestoneChipText: {
    fontFamily: Fonts.sansBold,
    fontSize: 11.2,
  },
  timelineScrollContent: {
    gap: 6,
    paddingHorizontal: 2,
    paddingVertical: 2,
  },
  timelineDayCard: {
    width: 52,
    alignItems: 'center',
    paddingVertical: 7,
    borderRadius: 16,
  },
  calDayName: { fontFamily: Fonts.sansSemiBold, fontSize: 10.5, marginBottom: 4 },
  calDayBubble: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calDayNum: { fontFamily: Fonts.sansBold, fontSize: 13.5 },
  calDotSlot: { height: 11, justifyContent: 'center', marginTop: 3 },
  calDot: { width: 5.5, height: 5.5, borderRadius: 3 },
  forecastWell: {
    padding: 12,
    gap: 9,
  },
  forecastHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  forecastDateLine: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11,
  },
  forecastMilestone: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 15.5,
    lineHeight: 20,
  },
  forecastStatsRow: {
    flexDirection: 'row',
    gap: 7,
  },
  forecastStatBox: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 7,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  forecastStatLabel: {
    fontFamily: Fonts.sansMedium,
    fontSize: 10,
  },
  forecastStatVal: {
    fontFamily: Fonts.sansBold,
    fontSize: 12.8,
    marginTop: 1,
  },
  forecastBody: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12.3,
    lineHeight: 17.5,
  },
  forecastTip: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11.4,
    lineHeight: 16,
  },
  sectionGap: { gap: 14 },
  heroCard: {
    overflow: 'hidden',
  },
  heroArtHeader: { height: 86, width: '100%', overflow: 'hidden' },
  heroArtImg: { width: '100%', height: '100%', opacity: 0.85 },
  heroInner: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    marginTop: -24,
    alignItems: 'center',
  },
  conceptionPillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 12,
    width: '100%',
  },
  conceptionDot: { width: 8, height: 8, borderRadius: 4 },
  conceptionPillText: { flex: 1, fontFamily: Fonts.sansMedium, fontSize: 12.5 },
  dialLegend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginTop: 10,
    marginBottom: 16,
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
  quickRow: { flexDirection: 'row', gap: 10 },
  quickCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 18,
    borderWidth: 1,
  },
  quickIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickBody: { flex: 1 },
  quickTitle: { fontFamily: Fonts.sansBold, fontSize: 13 },
  quickSub: { fontFamily: Fonts.sansRegular, fontSize: 11.5, marginTop: 1 },
  moodCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    gap: 11,
    marginTop: 16,
  },
  moodHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  moodTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 18 },
  moodSub: { fontFamily: Fonts.sansRegular, fontSize: 12, marginTop: 1 },
  moodLink: { fontFamily: Fonts.sansSemiBold, fontSize: 13 },
  quickNoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 15,
    borderWidth: 1,
    paddingLeft: 13,
    paddingRight: 7,
    paddingVertical: 6,
  },
  quickNoteInput: {
    flex: 1,
    minHeight: 36,
    maxHeight: 84,
    fontFamily: Fonts.sansRegular,
    fontSize: 13.5,
    paddingVertical: 4,
  },
  quickNoteSaveBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  savedHint: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
    marginTop: -4,
  },
  feelingPrompt: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    marginTop: 2,
  },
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
