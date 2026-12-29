import React, { useState, useCallback, useEffect, useMemo } from 'react';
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
  usePeriodControllerGet,
  usePeriodControllerCalendar,
  usePeriodControllerStart,
} from '@/src/api/generated/api';
import { LoadingScreen } from '@/src/components/LoadingScreen';
import { DatePickerModal } from '@/src/components/DatePickerModal';
import { MedicalDisclaimer } from '@/src/components/MedicalDisclaimer';
import { CycleDial } from '@/src/components/CycleDial';
import { customFetch } from '@/src/api/customFetch';
import { useQueryClient } from '@tanstack/react-query';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { localDateKey } from '@/src/utils/dateOnly';
import { useAuth } from '@/src/contexts/AuthContext';
import { isMaleUser } from '@/src/utils/gender';
import { LivingThemeBackdrop } from '@/src/components/LivingThemeBackdrop';
import {
  CelebrationBurst,
  RevealView,
  SpringButton,
  SpringCard,
  triggerHaptic,
} from '@/src/components/MotionKit';
import {
  computeCycleDayInsight,
  computeInsightForCalendarDate,
  type ChanceTier,
  type CyclePhaseKey,
} from '@/src/utils/cycleCalculator';

const DAY_NAMES = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const MONTHS_TR = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

function formatDateTr(dStr?: string | Date | null) {
  if (!dStr) return '—';
  const d = new Date(dStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
}

function getDaysRemaining(nextDateStr?: string | Date | null) {
  if (!nextDateStr) return null;
  const target = new Date(nextDateStr);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  const diffTime = target.getTime() - now.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

function phaseVisualMeta(
  phase: CyclePhaseKey,
  colors: ReturnType<typeof useTheme>['colors'],
) {
  switch (phase) {
    case 'menstrual':
      return {
        color: colors.primary,
        bg: colors.accentLight,
        icon: 'water-outline' as const,
      };
    case 'follicular':
      return {
        color: colors.accent,
        bg: colors.accentLight,
        icon: 'sunny-outline' as const,
      };
    case 'ovulation':
      return {
        color: colors.floTeal,
        bg: colors.floTealLight,
        icon: 'flower-outline' as const,
      };
    case 'luteal':
    default:
      return {
        color: Colors.pregnancy,
        bg: colors.inputBg,
        icon: 'moon-outline' as const,
      };
  }
}

function tierColor(tier: ChanceTier, colors: ReturnType<typeof useTheme>['colors']) {
  if (tier === 'peak') return colors.floTeal;
  if (tier === 'high') return colors.primary;
  if (tier === 'medium') return Colors.pregnancy;
  if (tier === 'low') return colors.accent;
  return colors.textMuted;
}

export default function PeriodScreen() {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const male = isMaleUser(user);

  const now = new Date();
  const todayStr = localDateKey(now);

  const [viewMonth, setViewMonth] = useState(now.getMonth() + 1);
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [selectedDateStr, setSelectedDateStr] = useState<string>(todayStr);

  const { data: periodData, isLoading, refetch } = usePeriodControllerGet({
    query: { enabled: !male },
  });
  const { data: calendarData, refetch: refetchCal } = usePeriodControllerCalendar(
    { month: viewMonth, year: viewYear },
    { query: { enabled: !male } },
  );
  const startMutation = usePeriodControllerStart();

  const [refreshing, setRefreshing] = useState(false);
  const [periodStartedToday, setPeriodStartedToday] = useState(false);
  const [lastActionDate, setLastActionDate] = useState<string | null>(null);
  const [lastActionType, setLastActionType] = useState<'started' | 'ended' | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [showStartFeedback, setShowStartFeedback] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [celebrateKey, setCelebrateKey] = useState(0);

  useEffect(() => {
    if (male) {
      Alert.alert('Erişim kısıtlandı', 'Regl takibi erkek kullanıcılar için geçerli değildir.');
      router.replace('/tabs/home');
    }
  }, [male, router]);

  useEffect(() => {
    const checkLastAction = async () => {
      try {
        const [d, t, legacyStart] = await Promise.all([
          AsyncStorage.getItem('last_period_action_date'),
          AsyncStorage.getItem('last_period_action_type'),
          AsyncStorage.getItem('last_period_start_date'),
        ]);
        if (d) setLastActionDate(d);
        if (t) setLastActionType(t as 'started' | 'ended');
        if (legacyStart === todayStr || (d === todayStr && t === 'started')) {
          setPeriodStartedToday(true);
        }
      } catch {}
    };
    checkLastAction();
  }, [todayStr]);

  const calDays = calendarData?.days ?? [];
  const calMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const d of calDays) {
      if (!d?.date) continue;
      const key = String(d.date).slice(0, 10);
      map.set(key, d.type ?? 'normal');
    }
    return map;
  }, [calDays]);

  useEffect(() => {
    if (calMap.get(todayStr) === 'period') {
      setPeriodStartedToday(true);
    }
  }, [calMap, todayStr]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    triggerHaptic('light');
    await Promise.all([refetch(), refetchCal()]);
    setRefreshing(false);
  }, [refetch, refetchCal]);

  const currentCycle = periodData?.currentCycle as Record<string, unknown> | null;
  const avgCycleLength = Number(periodData?.averageCycleLength ?? 28);
  const currentCycleDayNum = Number(currentCycle?.currentCycleDay ?? 1);
  const periodLengthNum = Number(currentCycle?.periodLength ?? 5);
  const cycleLengthNum = Number(currentCycle?.cycleLength ?? avgCycleLength ?? 28);

  const isInPeriod = currentCycle
    ? typeof currentCycle.isPeriodActive === 'boolean'
      ? Boolean(currentCycle.isPeriodActive)
      : currentCycleDayNum <= periodLengthNum
    : false;

  const todayInsight = useMemo(
    () =>
      computeCycleDayInsight({
        cycleDay: currentCycleDayNum,
        cycleLength: cycleLengthNum,
        periodLength: periodLengthNum,
        isPeriodActive: isInPeriod,
      }),
    [currentCycleDayNum, cycleLengthNum, periodLengthNum, isInPeriod],
  );

  // Derive cycle start date for arbitrary calendar day inspection
  const derivedCycleStart = useMemo(() => {
    if (currentCycle?.startDate) {
      const parsed = new Date(String(currentCycle.startDate));
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    const d = new Date();
    d.setDate(d.getDate() - Math.max(0, currentCycleDayNum - 1));
    return d;
  }, [currentCycle?.startDate, currentCycleDayNum]);

  const selectedDayInsight = useMemo(() => {
    const [y, m, d] = selectedDateStr.split('-').map(Number);
    if (!y || !m || !d) return todayInsight;
    const target = new Date(y, m - 1, d);
    if (selectedDateStr === todayStr) return todayInsight;
    return computeInsightForCalendarDate({
      targetDate: target,
      cycleStartDate: derivedCycleStart,
      cycleLength: cycleLengthNum,
      periodLength: periodLengthNum,
    });
  }, [selectedDateStr, todayStr, todayInsight, derivedCycleStart, cycleLengthNum, periodLengthNum]);

  const selectedDateFormatted = useMemo(() => {
    const [y, m, d] = selectedDateStr.split('-').map(Number);
    if (!y || !m || !d) return 'Bugün';
    const dt = new Date(y, m - 1, d);
    const label = dt.toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      weekday: 'long',
    });
    return selectedDateStr === todayStr ? `Bugün · ${label}` : label;
  }, [selectedDateStr, todayStr]);

  const phaseMeta = phaseVisualMeta(todayInsight.phase, colors);
  const chanceAccent = tierColor(todayInsight.chanceTier, colors);
  const progressPercent = Math.min(
    100,
    Math.max(0, Math.round((todayInsight.cycleDay / todayInsight.cycleLength) * 100)),
  );
  const daysRemaining = getDaysRemaining(currentCycle?.nextPeriodDate as string);

  const invalidatePeriodQueries = async () => {
    await queryClient.invalidateQueries({ queryKey: ['/api/period'] });
    await queryClient.invalidateQueries({ queryKey: ['/api/period/calendar'] });
    await queryClient.invalidateQueries({ queryKey: ['/api/dashboard'] });
    await Promise.all([refetch(), refetchCal()]);
  };

  const handleStartPeriod = async () => {
    if (actionLoading || startMutation.isPending) return;

    if (periodStartedToday || isInPeriod) {
      const isSameDayStart =
        (lastActionDate === todayStr && lastActionType === 'started') || currentCycleDayNum <= 1;
      const warningTitle = isSameDayStart ? 'Aynı gün regl bitişi' : 'Regl dönemini bitir';
      const warningMsg = isSameDayStart
        ? 'Adet kanamanızın bugün başladığını kaydetmiştiniz. Normal bir adet kanaması genellikle 3 ila 7 gün sürer.\n\nHenüz ilk günde kanamanızın bittiğini onaylamak istiyor musunuz?'
        : 'Adet kanamanızın bittiğini onaylamak istiyor musunuz?';

      Alert.alert(warningTitle, warningMsg, [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Evet, bitti',
          style: isSameDayStart ? 'destructive' : 'default',
          onPress: async () => {
            setActionLoading(true);
            try {
              await customFetch('/api/period/end', {
                method: 'POST',
                body: JSON.stringify({ date: todayStr }),
              });
              setPeriodStartedToday(false);
              setLastActionDate(todayStr);
              setLastActionType('ended');
              setCelebrateKey((k) => k + 1);
              await AsyncStorage.setItem('last_period_action_date', todayStr);
              await AsyncStorage.setItem('last_period_action_type', 'ended');
              await AsyncStorage.removeItem('last_period_start_date');
              await invalidatePeriodQueries();
              Alert.alert('Tamamlandı', 'Regl döneminiz tamamlandı olarak kaydedildi.');
            } catch {
              Alert.alert('Hata', 'Regl bitişi kaydedilemedi.');
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]);
      return;
    }

    const isSameDayEnd = lastActionDate === todayStr && lastActionType === 'ended';
    const startTitle = isSameDayEnd ? 'Aynı gün yeniden başlatma' : 'Regl başladı';
    const startMsg = isSameDayEnd
      ? 'Bugün adetinizin bittiğini kaydetmiştiniz. Yeniden adet başlangıcı kaydetmek döngünüzü güncelleyecektir. Onaylıyor musunuz?'
      : 'Regl döneminizin bugün başladığını onaylamak istiyor musunuz?';

    Alert.alert(startTitle, startMsg, [
      { text: 'İptal', style: 'cancel' },
      {
        text: 'Evet, başladı',
        onPress: () => {
          setActionLoading(true);
          startMutation.mutate(
            { data: { date: todayStr } },
            {
              onSuccess: async () => {
                await AsyncStorage.setItem('last_period_action_date', todayStr);
                await AsyncStorage.setItem('last_period_action_type', 'started');
                await AsyncStorage.setItem('last_period_start_date', todayStr);
                setLastActionDate(todayStr);
                setLastActionType('started');
                setPeriodStartedToday(true);
                setShowStartFeedback(true);
                setCelebrateKey((k) => k + 1);
                setTimeout(() => setShowStartFeedback(false), 3500);
                await invalidatePeriodQueries();
                Alert.alert('Kaydedildi', 'Regl başlangıcınız başarıyla kaydedildi.');
                setActionLoading(false);
              },
              onError: () => {
                setActionLoading(false);
                Alert.alert('Hata', 'Regl başlangıcı kaydedilemedi.');
              },
            },
          );
        },
      },
    ]);
  };

  const handleLogCustomDate = async (selectedDate: Date) => {
    const dateStr = localDateKey(selectedDate);
    try {
      await customFetch('/api/period/start', {
        method: 'POST',
        body: JSON.stringify({ date: dateStr }),
      });
      if (dateStr === todayStr) {
        await AsyncStorage.setItem('last_period_action_date', todayStr);
        await AsyncStorage.setItem('last_period_action_type', 'started');
        await AsyncStorage.setItem('last_period_start_date', todayStr);
        setLastActionDate(todayStr);
        setLastActionType('started');
        setPeriodStartedToday(true);
      }
      await queryClient.invalidateQueries({ queryKey: ['/api/period'] });
      await queryClient.invalidateQueries({ queryKey: ['/api/period/calendar'] });
      await queryClient.invalidateQueries({ queryKey: ['/api/period/history'] });
      await queryClient.invalidateQueries({ queryKey: ['/api/dashboard'] });
      await Promise.all([refetch(), refetchCal()]);
      Alert.alert('Kaydedildi', 'Regl başlangıç tarihi güncellendi.');
    } catch {
      Alert.alert('Hata', 'Kayıt yapılamadı.');
    }
  };

  const prevMonth = () => {
    triggerHaptic('selection');
    if (viewMonth === 1) {
      setViewMonth(12);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };
  const nextMonth = () => {
    triggerHaptic('selection');
    if (viewMonth === 12) {
      setViewMonth(1);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const monthName = `${MONTHS_TR[(viewMonth - 1 + 12) % 12]} ${viewYear}`;
  const firstDay = new Date(viewYear, viewMonth - 1, 1);
  const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
  const startDow = (firstDay.getDay() + 6) % 7;

  const getDayBg = (type?: string) => {
    if (type === 'period') return colors.primary;
    if (type === 'fertile') return colors.floTeal;
    if (type === 'ovulation') return Colors.pregnancy;
    if (type === 'predicted') return colors.primary + '32';
    return 'transparent';
  };

  if (isLoading) return <LoadingScreen />;

  if (!currentCycle) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <LivingThemeBackdrop subtle />
        <View style={[styles.header, { paddingTop: insets.top + 8, paddingHorizontal: 18 }]}>
          <Pressable
            onPress={() => router.back()}
            style={[styles.iconBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Döngü takibi</Text>
          <View style={{ width: 38 }} />
        </View>
        <View style={styles.emptyState}>
          <View style={[styles.emptyIconCircle, { backgroundColor: colors.accentLight }]}>
            <Ionicons name="calendar-outline" size={30} color={colors.primary} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Döngü takibini başlat</Text>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            Son adet tarihini girerek günlük evreni, tahmini yumurtlama gününü ve gebe kalma olasılığını takip edebilirsin.
          </Text>
          <SpringButton
            title="Takibi başlat"
            icon="water-outline"
            onPress={() => router.push('/setup/period')}
            style={{ width: 220, marginTop: 8 }}
          />
        </View>
      </View>
    );
  }

  const dialHeadline = isInPeriod
    ? `Regl ${todayInsight.cycleDay}. gün`
    : todayInsight.daysToOvulation === 0
      ? 'Yumurtlama\ngünü'
      : todayInsight.daysToOvulation <= 6
        ? `Ovülasyona\n${todayInsight.daysToOvulation} gün`
        : `${todayInsight.cycleDay}. gün`;

  const dialSubline =
    daysRemaining !== null && daysRemaining > 0
      ? `Sonraki regle ${daysRemaining} gün`
      : `${todayInsight.cycleLength} günlük döngü`;

  const gaugeFillPct = Math.min(100, Math.max(4, Math.round((todayInsight.conceptionPercent / 35) * 100)));

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LivingThemeBackdrop subtle />
      <CelebrationBurst triggerKey={celebrateKey} />

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 8 }]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Top Bar */}
        <RevealView delay={15} style={styles.header}>
          <Pressable
            onPress={() => {
              triggerHaptic('selection');
              router.back();
            }}
            style={[styles.iconBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </Pressable>
          <View style={styles.headerCenter}>
            <Text style={[styles.headerKicker, { color: colors.primary }]}>
              {todayInsight.phaseShortTitle} evre
            </Text>
            <Text style={[styles.headerTitle, { color: colors.text }]}>Döngü ve doğurganlık</Text>
          </View>
          <Pressable
            onPress={() => {
              triggerHaptic('selection');
              setShowDatePicker(true);
            }}
            style={[styles.iconBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
            accessibilityLabel="Geçmiş regl tarihi ekle"
          >
            <Ionicons name="calendar-number-outline" size={19} color={colors.primary} />
          </Pressable>
        </RevealView>

        {/* Flagship Luminous Hero Dial Card */}
        <RevealView
          delay={45}
          style={[styles.heroCard, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <View style={styles.heroArtworkStrip}>
            <Image
              source={AppImages.artPeriodCalendar}
              style={styles.heroArtworkImg}
              resizeMode="cover"
            />
            <LinearGradient
              colors={['transparent', colors.card]}
              start={{ x: 0.5, y: 0.08 }}
              end={{ x: 0.5, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
          </View>

          <View style={styles.heroDialWrap}>
            <CycleDial
              currentCycleDay={todayInsight.cycleDay}
              cycleLength={todayInsight.cycleLength}
              periodLength={todayInsight.periodLength}
              isPeriodActive={isInPeriod}
              kicker={todayInsight.phaseShortTitle}
              headline={dialHeadline}
              subline={dialSubline}
              conceptionPercent={todayInsight.conceptionPercent}
              size={268}
            />

            {/* Phase Progress Bar */}
            <View style={styles.progressSection}>
              <View style={[styles.progressTrack, { backgroundColor: colors.inputBg }]}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${progressPercent}%`, backgroundColor: phaseMeta.color },
                  ]}
                />
              </View>
              <View style={styles.progressMetaRow}>
                <Text style={[styles.progressLabel, { color: colors.textMuted }]}>1. gün</Text>
                <Text style={[styles.progressCenterLabel, { color: phaseMeta.color }]}>
                  {todayInsight.cycleDay} / {todayInsight.cycleLength}. gün (%{progressPercent})
                </Text>
                <Text style={[styles.progressLabel, { color: colors.textMuted }]}>
                  {todayInsight.cycleLength}. gün
                </Text>
              </View>
            </View>

            {/* Feedback pills */}
            {showStartFeedback && (
              <View style={[styles.feedbackPill, { backgroundColor: Colors.success + '18' }]}>
                <Ionicons name="checkmark-circle-outline" size={16} color={Colors.success} />
                <Text style={[styles.feedbackPillText, { color: Colors.success }]}>
                  Regl başlangıcınız kaydedildi
                </Text>
              </View>
            )}

            {lastActionDate === todayStr && !showStartFeedback && (
              <View style={[styles.feedbackPill, { backgroundColor: colors.inputBg }]}>
                <Ionicons name="checkmark-outline" size={14} color={colors.primary} />
                <Text style={[styles.feedbackPillText, { color: colors.textSecondary }]}>
                  {lastActionType === 'started'
                    ? 'Bugün adet başlangıcı kaydedildi (1. gün)'
                    : 'Bugün adet tamamlandı olarak kaydedildi'}
                </Text>
              </View>
            )}

            <SpringButton
              title={
                actionLoading || startMutation.isPending
                  ? 'İşleniyor...'
                  : periodStartedToday || isInPeriod
                    ? 'Regl bitti olarak işaretle'
                    : 'Bugün regl başladı'
              }
              icon={periodStartedToday || isInPeriod ? 'checkmark-circle-outline' : 'water-outline'}
              color={periodStartedToday || isInPeriod ? colors.floTeal : colors.primary}
              lipColor={periodStartedToday || isInPeriod ? '#2D5F53' : colors.primaryDark}
              onPress={handleStartPeriod}
              loading={actionLoading || startMutation.isPending}
              haptic="medium"
              style={{ width: '100%', marginTop: 14 }}
            />
          </View>
        </RevealView>

        {/* Detailed Daily Conception Probability Card */}
        <RevealView
          delay={85}
          style={[styles.chanceCard, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <View style={styles.chanceTopRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardKicker, { color: chanceAccent }]}>
                BUGÜNKÜ GEBE KALMA OLASILIĞI
              </Text>
              <Text style={[styles.chanceHeadline, { color: colors.text }]}>
                {todayInsight.chanceLabel}
              </Text>
            </View>
            <View
              style={[
                styles.percentBadge,
                {
                  backgroundColor: isDark ? chanceAccent + '26' : chanceAccent + '18',
                  borderColor: chanceAccent + '45',
                },
              ]}
            >
              <Text style={[styles.percentNumber, { color: chanceAccent }]}>
                %{todayInsight.conceptionPercent}
              </Text>
              <Text style={[styles.percentSub, { color: colors.textMuted }]}>günlük tahmin</Text>
            </View>
          </View>

          {/* Probability Gauge */}
          <View style={styles.gaugeWrap}>
            <View style={[styles.gaugeTrack, { backgroundColor: colors.inputBg }]}>
              <View
                style={[
                  styles.gaugeFill,
                  { width: `${gaugeFillPct}%`, backgroundColor: chanceAccent },
                ]}
              />
            </View>
            <View style={styles.gaugeLabels}>
              <Text style={[styles.gaugeLabelText, { color: colors.textMuted }]}>%1 Çok düşük</Text>
              <Text style={[styles.gaugeLabelText, { color: colors.textMuted }]}>%16 Orta</Text>
              <Text style={[styles.gaugeLabelText, { color: colors.textMuted }]}>%33 Zirve</Text>
            </View>
          </View>

          <Text style={[styles.chanceBody, { color: colors.text }]}>
            {todayInsight.chanceExplanation}
          </Text>

          <View style={[styles.bioBox, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
            <View style={styles.bioHeaderRow}>
              <Ionicons name="information-circle-outline" size={16} color={chanceAccent} />
              <Text style={[styles.bioTitle, { color: colors.text }]}>Neden bu oranda?</Text>
            </View>
            <Text style={[styles.bioText, { color: colors.textSecondary }]}>
              {todayInsight.biologicalReason}
            </Text>
          </View>

          <View style={[styles.tomorrowRow, { borderTopColor: colors.border }]}>
            <Ionicons name="arrow-forward-circle-outline" size={17} color={colors.primary} />
            <Text style={[styles.tomorrowText, { color: colors.textSecondary }]}>
              <Text style={{ fontFamily: Fonts.sansBold, color: colors.text }}>Yarın: </Text>
              {todayInsight.tomorrowHint}
            </Text>
          </View>
        </RevealView>

        {/* 3 Sleek Metric Cards */}
        <RevealView delay={110} style={styles.statsRow}>
          <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.statIconWrap, { backgroundColor: colors.accentLight }]}>
              <Ionicons name="sync-outline" size={16} color={colors.primary} />
            </View>
            <Text style={[styles.statValue, { color: colors.text }]}>{avgCycleLength} gün</Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>Ortalama döngü</Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.statIconWrap, { backgroundColor: colors.accentLight }]}>
              <Ionicons name="hourglass-outline" size={16} color={colors.primary} />
            </View>
            <Text style={[styles.statValue, { color: colors.text }]}>{periodLengthNum} gün</Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>Regl süresi</Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.statIconWrap, { backgroundColor: colors.floTealLight }]}>
              <Ionicons name="sparkles-outline" size={16} color={colors.floTeal} />
            </View>
            <Text style={[styles.statValue, { color: colors.text }]}>
              {formatDateTr(currentCycle?.ovulationDate as string)}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>Yumurtlama</Text>
          </View>
        </RevealView>

        {/* Plain-Turkish Phase Explanation Card */}
        <RevealView
          delay={130}
          style={[styles.phaseExplainCard, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <View style={styles.phaseExplainHeader}>
            <View style={[styles.phaseExplainIcon, { backgroundColor: phaseMeta.bg }]}>
              <Ionicons name={phaseMeta.icon} size={19} color={phaseMeta.color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.phaseExplainTitle, { color: colors.text }]}>
                {todayInsight.phaseTitle}
              </Text>
              <Text style={[styles.phaseExplainHormone, { color: phaseMeta.color }]}>
                {todayInsight.hormoneSummary}
              </Text>
            </View>
          </View>
          <Text style={[styles.phaseExplainBody, { color: colors.textSecondary }]}>
            {todayInsight.phasePlainDefinition}
          </Text>
          <View style={[styles.careTipBox, { backgroundColor: colors.inputBg }]}>
            <Ionicons name="nutrition-outline" size={15} color={colors.floTeal} />
            <Text style={[styles.careTipText, { color: colors.textSecondary }]}>
              {todayInsight.bodyCareTip}
            </Text>
          </View>
        </RevealView>

        {/* Interactive Monthly Calendar + Day Inspector */}
        <RevealView
          delay={155}
          style={[styles.calCard, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <View style={styles.calHeader}>
            <Pressable
              onPress={prevMonth}
              style={[styles.calNavBtn, { backgroundColor: colors.inputBg }]}
            >
              <Ionicons name="chevron-back" size={18} color={colors.text} />
            </Pressable>
            <View style={{ alignItems: 'center' }}>
              <Text style={[styles.calMonth, { color: colors.text }]}>
                {monthName.charAt(0).toLocaleUpperCase('tr-TR')}
                {monthName.slice(1)}
              </Text>
              <Text style={[styles.calHint, { color: colors.textMuted }]}>
                Olasılık için bir güne dokun
              </Text>
            </View>
            <Pressable
              onPress={nextMonth}
              style={[styles.calNavBtn, { backgroundColor: colors.inputBg }]}
            >
              <Ionicons name="chevron-forward" size={18} color={colors.text} />
            </Pressable>
          </View>

          <View style={styles.dayNamesRow}>
            {DAY_NAMES.map((d) => (
              <Text key={d} style={[styles.dayName, { color: colors.textMuted }]}>
                {d}
              </Text>
            ))}
          </View>

          <View style={styles.calGrid}>
            {Array.from({ length: startDow }).map((_, i) => (
              <View key={`e${i}`} style={styles.calCell} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const dateStr = `${viewYear}-${String(viewMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const type = calMap.get(dateStr);
              const bg = getDayBg(type);
              const isToday = dateStr === todayStr;
              const isSelected = dateStr === selectedDateStr;
              const hasBg = type === 'period' || type === 'fertile' || type === 'ovulation';

              return (
                <Pressable
                  key={day}
                  style={styles.calCell}
                  onPress={() => {
                    triggerHaptic('selection');
                    setSelectedDateStr(dateStr);
                  }}
                >
                  <View
                    style={[
                      styles.calDay,
                      { backgroundColor: bg },
                      isToday && !hasBg && { borderColor: colors.primary, borderWidth: 1.6 },
                      isSelected && {
                        borderColor: hasBg ? colors.text : colors.primary,
                        borderWidth: 2.2,
                        transform: [{ scale: 1.07 }],
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.calDayText,
                        {
                          color: hasBg
                            ? '#FFFFFF'
                            : type === 'predicted'
                              ? colors.primary
                              : colors.text,
                        },
                        (hasBg || isToday || isSelected) && { fontFamily: Fonts.sansBold },
                        isToday && !hasBg && { color: colors.primary },
                      ]}
                    >
                      {day}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.legend}>
            <LegendDot color={colors.primary} label="Regl" textColor={colors.textMuted} />
            <LegendDot color={colors.floTeal} label="Doğurgan" textColor={colors.textMuted} />
            <LegendDot color={Colors.pregnancy} label="Yumurtlama" textColor={colors.textMuted} />
            <LegendDot color={colors.primary + '55'} label="Tahmini" textColor={colors.textMuted} />
          </View>

          {/* Selected Day Inspector Drawer inside Calendar Card */}
          <View
            style={[
              styles.inspectorBox,
              { backgroundColor: colors.inputBg, borderColor: colors.border },
            ]}
          >
            <View style={styles.inspectorTop}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.inspectorDate, { color: colors.text }]}>
                  {selectedDateFormatted}
                </Text>
                <Text style={[styles.inspectorSub, { color: colors.textMuted }]}>
                  Döngü {selectedDayInsight.cycleDay}. günü · {selectedDayInsight.phaseShortTitle} evre
                </Text>
              </View>
              <View
                style={[
                  styles.inspectorPctPill,
                  {
                    backgroundColor:
                      tierColor(selectedDayInsight.chanceTier, colors) + '20',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.inspectorPctText,
                    { color: tierColor(selectedDayInsight.chanceTier, colors) },
                  ]}
                >
                  ~%{selectedDayInsight.conceptionPercent}
                </Text>
              </View>
            </View>
            <Text style={[styles.inspectorDesc, { color: colors.textSecondary }]}>
              {selectedDayInsight.chanceLabel}: {selectedDayInsight.chanceExplanation}
            </Text>
          </View>
        </RevealView>

        {/* Primary Action Row */}
        <View style={styles.actionRow}>
          <SpringCard
            delay={170}
            style={[styles.actionCard, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => router.push('/period/symptoms')}
          >
            <View style={[styles.actionIconBox, { backgroundColor: colors.accentLight }]}>
              <Ionicons name="add-circle-outline" size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.actionLabel, { color: colors.text }]}>Semptom ekle</Text>
              <Text style={[styles.actionSub, { color: colors.textMuted }]}>Ağrı, ruh hali, su</Text>
            </View>
          </SpringCard>

          <SpringCard
            delay={195}
            style={[styles.actionCard, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => router.push('/period/history')}
          >
            <View style={[styles.actionIconBox, { backgroundColor: colors.floTealLight }]}>
              <Ionicons name="time-outline" size={20} color={colors.floTeal} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.actionLabel, { color: colors.text }]}>Döngü geçmişi</Text>
              <Text style={[styles.actionSub, { color: colors.textMuted }]}>Önceki kayıtlar</Text>
            </View>
          </SpringCard>
        </View>

        {/* Clinical Guides Grid */}
        <Text style={[styles.sectionHeading, { color: colors.text }]}>Rehber ve araçlar</Text>
        <View style={styles.toolsGrid}>
          {[
            { title: 'Doğurganlık', icon: 'rose-outline', route: '/period/fertility-guide', color: colors.floTeal },
            { title: 'BBT grafiği', icon: 'thermometer-outline', route: '/period/bbt-chart', color: colors.primary },
            { title: 'PMS rehberi', icon: 'partly-sunny-outline', route: '/period/pms-guide', color: Colors.pregnancy },
            { title: 'PCOS rehberi', icon: 'fitness-outline', route: '/period/pcos-guide', color: colors.primaryDark },
            { title: 'Akıntı rehberi', icon: 'beaker-outline', route: '/period/discharge-guide', color: colors.floTeal },
            { title: 'Korunma', icon: 'shield-checkmark-outline', route: '/period/contraception-guide', color: colors.accent },
          ].map((t, idx) => (
            <SpringCard
              key={t.route}
              delay={Math.min(205 + idx * 25, 340)}
              style={[styles.toolCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => router.push(t.route as any)}
            >
              <View style={[styles.toolIcon, { backgroundColor: t.color + '1D' }]}>
                <Ionicons name={t.icon as any} size={18} color={t.color} />
              </View>
              <Text style={[styles.toolTitle, { color: colors.text }]} numberOfLines={2}>
                {t.title}
              </Text>
            </SpringCard>
          ))}
        </View>

        <MedicalDisclaimer variant="fertility" style={{ marginHorizontal: 2, marginTop: 6 }} />
        <View style={{ height: 34 }} />

        <DatePickerModal
          visible={showDatePicker}
          onClose={() => setShowDatePicker(false)}
          onSelect={handleLogCustomDate}
          selectedDate={new Date()}
          maxDate={new Date()}
          accentColor={colors.primary}
        />
      </ScrollView>
    </View>
  );
}

function LegendDot({
  color,
  label,
  textColor,
}: {
  color: string;
  label: string;
  textColor: string;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
      <Text style={{ fontSize: 11.5, color: textColor, fontFamily: Fonts.sansMedium }}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 18 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    gap: 10,
  },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerKicker: {
    fontFamily: Fonts.sansBold,
    fontSize: 10.5,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  headerTitle: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 21,
    letterSpacing: -0.2,
    includeFontPadding: false,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  heroCard: {
    borderRadius: 28,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 16,
  },
  heroArtworkStrip: {
    height: 82,
    width: '100%',
    overflow: 'hidden',
  },
  heroArtworkImg: { width: '100%', height: '100%', opacity: 0.88 },
  heroDialWrap: {
    paddingHorizontal: 18,
    paddingBottom: 20,
    marginTop: -26,
    alignItems: 'center',
  },
  progressSection: { width: '100%', marginTop: 14 },
  progressTrack: { height: 8, borderRadius: 4, width: '100%', overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },
  progressMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 7,
  },
  progressLabel: { fontFamily: Fonts.sansMedium, fontSize: 11 },
  progressCenterLabel: { fontFamily: Fonts.sansBold, fontSize: 11.5 },
  feedbackPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    marginTop: 12,
  },
  feedbackPillText: { fontFamily: Fonts.sansSemiBold, fontSize: 12.5 },

  chanceCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    marginBottom: 16,
    gap: 12,
  },
  chanceTopRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardKicker: {
    fontFamily: Fonts.sansBold,
    fontSize: 10.5,
    letterSpacing: 0.9,
    marginBottom: 3,
  },
  chanceHeadline: { fontFamily: Fonts.serifSemiBold, fontSize: 21, letterSpacing: -0.2 },
  percentBadge: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    minWidth: 82,
  },
  percentNumber: { fontFamily: Fonts.serifSemiBold, fontSize: 24, includeFontPadding: false },
  percentSub: { fontFamily: Fonts.sansMedium, fontSize: 10, marginTop: 1 },
  gaugeWrap: { gap: 6 },
  gaugeTrack: { height: 9, borderRadius: 5, width: '100%', overflow: 'hidden' },
  gaugeFill: { height: '100%', borderRadius: 5 },
  gaugeLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  gaugeLabelText: { fontFamily: Fonts.sansMedium, fontSize: 10.5 },
  chanceBody: { fontFamily: Fonts.sansMedium, fontSize: 13.8, lineHeight: 21 },
  bioBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 13,
    gap: 6,
  },
  bioHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bioTitle: { fontFamily: Fonts.sansBold, fontSize: 13 },
  bioText: { fontFamily: Fonts.sansRegular, fontSize: 13, lineHeight: 19.5 },
  tomorrowRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  tomorrowText: { flex: 1, fontFamily: Fonts.sansRegular, fontSize: 13, lineHeight: 19 },

  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  statCard: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    gap: 4,
  },
  statIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  statValue: { fontFamily: Fonts.sansBold, fontSize: 14 },
  statLabel: { fontFamily: Fonts.sansMedium, fontSize: 10.5, textAlign: 'center' },

  phaseExplainCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
    marginBottom: 16,
    gap: 11,
  },
  phaseExplainHeader: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  phaseExplainIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phaseExplainTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 17 },
  phaseExplainHormone: { fontFamily: Fonts.sansSemiBold, fontSize: 12, marginTop: 1 },
  phaseExplainBody: { fontFamily: Fonts.sansRegular, fontSize: 13.8, lineHeight: 20.5 },
  careTipBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderRadius: 14,
    padding: 12,
  },
  careTipText: { flex: 1, fontFamily: Fonts.sansMedium, fontSize: 12.8, lineHeight: 19 },

  calCard: {
    borderRadius: 24,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
  },
  calHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  calNavBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calMonth: { fontFamily: Fonts.serifSemiBold, fontSize: 18 },
  calHint: { fontFamily: Fonts.sansRegular, fontSize: 11, marginTop: 1 },
  dayNamesRow: { flexDirection: 'row', marginBottom: 8 },
  dayName: { flex: 1, textAlign: 'center', fontFamily: Fonts.sansSemiBold, fontSize: 11.5 },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calCell: { width: '14.28%', alignItems: 'center', marginBottom: 7 },
  calDay: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calDayText: { fontFamily: Fonts.sansMedium, fontSize: 13.5 },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 14,
    marginTop: 10,
    marginBottom: 14,
    flexWrap: 'wrap',
  },
  inspectorBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 7,
  },
  inspectorTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  inspectorDate: { fontFamily: Fonts.sansBold, fontSize: 13.5, textTransform: 'capitalize' },
  inspectorSub: { fontFamily: Fonts.sansMedium, fontSize: 12, marginTop: 1 },
  inspectorPctPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 12,
  },
  inspectorPctText: { fontFamily: Fonts.sansBold, fontSize: 14 },
  inspectorDesc: { fontFamily: Fonts.sansRegular, fontSize: 12.8, lineHeight: 19 },

  actionRow: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  actionCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
  },
  actionIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: { fontFamily: Fonts.sansBold, fontSize: 13.5 },
  actionSub: { fontFamily: Fonts.sansRegular, fontSize: 11.5, marginTop: 1 },

  sectionHeading: { fontFamily: Fonts.serifSemiBold, fontSize: 19, marginBottom: 12 },
  toolsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  toolCard: {
    width: '31%',
    minWidth: 100,
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    gap: 8,
  },
  toolIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolTitle: { fontFamily: Fonts.sansSemiBold, fontSize: 11.5, textAlign: 'center' },

  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 12,
  },
  emptyIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 22, textAlign: 'center' },
  emptyText: { fontFamily: Fonts.sansRegular, fontSize: 14, textAlign: 'center', lineHeight: 21 },
});
