import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Linking,
  PermissionsAndroid,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { Pedometer } from 'expo-sensors';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import { useAuth } from '@/src/contexts/AuthContext';
import { localDateKey } from '@/src/utils/dateOnly';
import {
  EditorialScreen,
  EditorialSectionHeader,
  IllustratedBanner,
} from '@/src/components/ScreenShell';
import { RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

const DAY_MS = 24 * 60 * 60 * 1000;
const DAY_LABELS = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const GOAL_OPTIONS = [6000, 8000, 10000] as const;

type PermStatus = 'checking' | 'granted' | 'denied' | 'blocked' | 'unavailable';

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export default function ActivityTrackerScreen() {
  const { colors, isDark } = useTheme();
  const { user } = useAuth();

  const storageKey = `pusena_steps_history_${user?.id || 'guest'}`;
  const goalKey = `pusena_steps_goal_${user?.id || 'guest'}`;

  const [permStatus, setPermStatus] = useState<PermStatus>('checking');
  const [target, setTarget] = useState<number>(8000);
  const [steps, setSteps] = useState<number>(0);
  const [historyMap, setHistoryMap] = useState<Record<string, number>>({});
  const [liveSessionSteps, setLiveSessionSteps] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string>('Adım sensörü kontrol ediliyor...');

  const lastWatchValRef = useRef<number>(0);
  const stepsRef = useRef<number>(0);
  const historyRef = useRef<Record<string, number>>({});
  const subRef = useRef<{ remove: () => void } | null>(null);

  const persistSteps = useCallback(
    async (nextTodaySteps: number) => {
      const todayStr = localDateKey();
      const nextMap = { ...historyRef.current, [todayStr]: nextTodaySteps };
      historyRef.current = nextMap;
      stepsRef.current = nextTodaySteps;
      setSteps(nextTodaySteps);
      setHistoryMap(nextMap);
      try {
        await AsyncStorage.setItem(storageKey, JSON.stringify(nextMap));
      } catch {}
    },
    [storageKey],
  );

  const startLiveTracking = useCallback(async () => {
    subRef.current?.remove();
    subRef.current = null;
    lastWatchValRef.current = 0;

    // Load saved local history first
    let savedMap: Record<string, number> = {};
    try {
      const raw = await AsyncStorage.getItem(storageKey);
      if (raw) savedMap = JSON.parse(raw) || {};
    } catch {}

    const todayStr = localDateKey();
    const savedToday = Number(savedMap[todayStr] || 0);

    // On iOS, Pedometer.getStepCountAsync reads full historical Health/CoreMotion data
    if (Platform.OS === 'ios') {
      const todayStart = startOfDay(new Date());
      try {
        const todayRes = await Pedometer.getStepCountAsync(todayStart, new Date());
        const iosToday = Math.max(savedToday, todayRes?.steps ?? 0);
        savedMap[todayStr] = iosToday;
        for (let i = 6; i >= 1; i--) {
          const dayStart = new Date(todayStart.getTime() - i * DAY_MS);
          const dayEnd = new Date(dayStart.getTime() + DAY_MS - 1);
          const key = localDateKey(dayStart);
          try {
            const r = await Pedometer.getStepCountAsync(dayStart, dayEnd);
            savedMap[key] = Math.max(savedMap[key] || 0, r?.steps ?? 0);
          } catch {}
        }
      } catch {}
    }

    historyRef.current = savedMap;
    stepsRef.current = Number(savedMap[todayStr] || 0);
    setHistoryMap(savedMap);
    setSteps(stepsRef.current);

    try {
      await AsyncStorage.setItem(storageKey, JSON.stringify(savedMap));
    } catch {}

    setStatusMessage(
      Platform.OS === 'android'
        ? 'Adım sensörü aktif! Yürüdükçe adımların canlı olarak sayılır ve günlük grafiğe kaydedilir.'
        : 'Hareket sensörü aktif; günlük adım verilerin otomatik güncelleniyor.',
    );

    try {
      subRef.current = Pedometer.watchStepCount((result) => {
        const reported = Number(result?.steps ?? 0);
        const delta =
          reported >= lastWatchValRef.current
            ? reported - lastWatchValRef.current
            : reported;
        lastWatchValRef.current = reported;
        if (delta > 0) {
          setLiveSessionSteps((s) => s + delta);
          void persistSteps(stepsRef.current + delta);
        }
      });
    } catch {
      setStatusMessage(
        'Canlı sensör başlatılamadı; yürüyüşünü aşağıdaki hızlı ekle butonlarıyla kaydedebilirsin.',
      );
    }
  }, [persistSteps, storageKey]);

  const checkAndInitSensor = useCallback(async () => {
    setPermStatus('checking');
    try {
      const savedGoal = await AsyncStorage.getItem(goalKey);
      if (savedGoal) {
        const parsed = parseInt(savedGoal, 10);
        if (!Number.isNaN(parsed) && parsed >= 2000) setTarget(parsed);
      }
    } catch {}

    // Load cached steps immediately so UI never looks blank
    try {
      const raw = await AsyncStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) || {};
        historyRef.current = parsed;
        setHistoryMap(parsed);
        const todayVal = Number(parsed[localDateKey()] || 0);
        stepsRef.current = todayVal;
        setSteps(todayVal);
      }
    } catch {}

    // Step 1: Check Android runtime ACTIVITY_RECOGNITION permission (Android 10 / API 29+)
    if (Platform.OS === 'android' && Number(Platform.Version) >= 29) {
      const perm = PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION;
      if (perm) {
        const hasPerm = await PermissionsAndroid.check(perm).catch(() => false);
        if (!hasPerm) {
          setPermStatus('denied');
          setStatusMessage(
            'Telefonunun adım sayacını okuyabilmek için Android "Fiziksel etkinlik" izni gerekiyor. Aşağıdaki butona dokunarak tek seferde onay verebilirsin.',
          );
          return;
        }
      }
    }

    // Step 2: Check Expo Pedometer permission & hardware availability
    try {
      const permRes = await Pedometer.getPermissionsAsync();
      if (!permRes.granted) {
        setPermStatus(permRes.canAskAgain === false ? 'blocked' : 'denied');
        setStatusMessage(
          'Adım sayacının çalışması için hareket & fiziksel etkinlik iznini onaylaman gerekiyor.',
        );
        return;
      }
    } catch {}

    const available = await Pedometer.isAvailableAsync().catch(() => false);
    if (!available) {
      setPermStatus('unavailable');
      setStatusMessage(
        'Bu cihazda donanımsal adım sensörü yanıt vermiyor. Yürüyüşlerini aşağıdaki hızlı adımlarla manuel kaydedebilirsin.',
      );
      return;
    }

    setPermStatus('granted');
    await startLiveTracking();
  }, [goalKey, startLiveTracking, storageKey]);

  useEffect(() => {
    void checkAndInitSensor();
    return () => {
      subRef.current?.remove();
      subRef.current = null;
    };
  }, [checkAndInitSensor]);

  const handleRequestPermission = async () => {
    triggerHaptic('medium');
    if (Platform.OS === 'android' && Number(Platform.Version) >= 29) {
      const perm = PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION;
      if (perm) {
        const res = await PermissionsAndroid.request(perm, {
          title: 'Adım sayacı izni',
          message:
            'Pusena günlük adımlarını sayabilmek ve haftalık aktivite grafiğini oluşturabilmek için fiziksel etkinlik sensörüne erişmek istiyor.',
          buttonPositive: 'İzin ver',
          buttonNegative: 'Vazgeç',
        });
        if (res === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
          setPermStatus('blocked');
          setStatusMessage(
            'İzin daha önce kalıcı olarak reddedilmiş. Ayarları açıp "Fiziksel etkinlik" iznini etkinleştirebilirsin.',
          );
          return;
        }
        if (res !== PermissionsAndroid.RESULTS.GRANTED) {
          setPermStatus('denied');
          return;
        }
      }
    }

    try {
      const expoRes = await Pedometer.requestPermissionsAsync();
      if (!expoRes.granted) {
        setPermStatus(expoRes.canAskAgain === false ? 'blocked' : 'denied');
        return;
      }
    } catch {}

    const available = await Pedometer.isAvailableAsync().catch(() => false);
    if (!available) {
      setPermStatus('unavailable');
      setStatusMessage(
        'İzin verildi ancak cihaz adım sensörü raporlamıyor. Yürüyüşlerini hızlı ekle ile takip edebilirsin.',
      );
      return;
    }

    setPermStatus('granted');
    triggerHaptic('success');
    await startLiveTracking();
  };

  const handleAddManualSteps = async (delta: number) => {
    triggerHaptic('selection');
    await persistSteps(Math.max(0, stepsRef.current + delta));
  };

  const handleSelectGoal = async (nextGoal: number) => {
    triggerHaptic('selection');
    setTarget(nextGoal);
    try {
      await AsyncStorage.setItem(goalKey, String(nextGoal));
    } catch {}
  };

  // Build last 7 days chart from persistent historyMap
  const weekDays = Array.from({ length: 7 }, (_, idx) => {
    const i = 6 - idx;
    const d = new Date(startOfDay(new Date()).getTime() - i * DAY_MS);
    const key = localDateKey(d);
    const val = i === 0 ? steps : Number(historyMap[key] || 0);
    return {
      key,
      label: DAY_LABELS[d.getDay()],
      val,
      isToday: i === 0,
    };
  });

  const percent = Math.min(100, Math.round((steps / Math.max(1, target)) * 100));
  const distanceKm = steps > 0 ? (steps * 0.72) / 1000 : 0;
  const calories = steps > 0 ? Math.round(steps * 0.042) : 0;
  const activeMin = steps > 0 ? Math.round(steps / 100) : 0;

  const ringSize = 186;
  const ringStroke = 12;
  const ringR = (ringSize - ringStroke) / 2;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset = ringCirc * (1 - percent / 100);

  return (
    <EditorialScreen
      kicker="Günlük hareket"
      title="Aktivite ve adım"
      subtitle={
        permStatus === 'granted'
          ? 'Canlı adım sayacı aktif'
          : permStatus === 'denied' || permStatus === 'blocked'
            ? 'Telefon adım izni bekleniyor'
            : 'Hareket takibi'
      }
    >
      <RevealView delay={20}>
        <IllustratedBanner
          image={AppImages.artActivityWalk}
          kicker={permStatus === 'granted' ? 'SENSÖR AKTİF' : 'İZİN & TAKİP'}
          title="Her adımın kayıt altında"
          subtitle="Günlük hedefine ulaş, haftalık hareket ritmini izle"
          height={142}
          style={{ marginBottom: 14 }}
        />
      </RevealView>

      {/* Permission Request Banner (when Android/iOS permission is missing or blocked) */}
      {(permStatus === 'denied' || permStatus === 'blocked') && (
        <RevealView delay={35}>
          <View
            style={[
              styles.permCard,
              { backgroundColor: colors.cardElevated, borderColor: colors.primary + '55' },
            ]}
          >
            <View style={styles.permHeader}>
              <View style={[styles.permIcon, { backgroundColor: colors.accentLight }]}>
                <Ionicons name="shield-checkmark-outline" size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.permTitle, { color: colors.text }]}>
                  Adım sayacı için izin gerekiyor
                </Text>
                <Text style={[styles.permBody, { color: colors.textSecondary }]}>
                  {statusMessage}
                </Text>
              </View>
            </View>
            <SpringButton
              title={
                permStatus === 'blocked'
                  ? 'Telefon ayarlarını aç'
                  : 'Fiziksel etkinlik izni ver'
              }
              icon={permStatus === 'blocked' ? 'settings-outline' : 'walk-outline'}
              onPress={() => {
                if (permStatus === 'blocked') {
                  void Linking.openSettings();
                } else {
                  void handleRequestPermission();
                }
              }}
            />
          </View>
        </RevealView>
      )}

      {/* Luminous Step Ring Hero Card */}
      <RevealView delay={55}>
        <View
          style={[
            styles.heroCard,
            { backgroundColor: colors.cardElevated, borderColor: colors.border },
          ]}
        >
          <View style={styles.ringWrap}>
            <Svg width={ringSize} height={ringSize} viewBox={`0 0 ${ringSize} ${ringSize}`}>
              <Circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={ringR}
                stroke={isDark ? 'rgba(255,255,255,0.09)' : 'rgba(130,115,120,0.14)'}
                strokeWidth={ringStroke}
                fill="none"
              />
              <Circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={ringR}
                stroke={colors.floTeal}
                strokeWidth={ringStroke}
                strokeLinecap="round"
                strokeDasharray={`${ringCirc} ${ringCirc}`}
                strokeDashoffset={ringOffset}
                transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`}
                fill="none"
              />
            </Svg>
            <View style={styles.ringCenter}>
              <Ionicons name="footsteps-outline" size={24} color={colors.floTeal} />
              <Text style={[styles.stepNumber, { color: colors.text }]}>
                {steps.toLocaleString('tr-TR')}
              </Text>
              <Text style={[styles.stepTarget, { color: colors.textMuted }]}>
                Hedef {target.toLocaleString('tr-TR')} (%{percent})
              </Text>
            </View>
          </View>

          {liveSessionSteps > 0 && (
            <View style={[styles.livePill, { backgroundColor: colors.floTealLight }]}>
              <View style={[styles.liveDot, { backgroundColor: colors.floTeal }]} />
              <Text style={[styles.livePillText, { color: colors.floTeal }]}>
                Canlı sensör: +{liveSessionSteps.toLocaleString('tr-TR')} adım algılandı
              </Text>
            </View>
          )}

          {/* Goal selector chips */}
          <View style={styles.goalRow}>
            {GOAL_OPTIONS.map((g) => {
              const sel = target === g;
              return (
                <Pressable
                  key={g}
                  onPress={() => void handleSelectGoal(g)}
                  style={[
                    styles.goalChip,
                    {
                      backgroundColor: sel ? colors.primary : colors.inputBg,
                      borderColor: sel ? colors.primaryDark : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.goalChipText,
                      { color: sel ? '#FFFFFF' : colors.textSecondary },
                    ]}
                  >
                    {(g / 1000).toFixed(0)}k hedef
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Quick walk logging fallback / supplement */}
          <View style={styles.quickAddWrap}>
            <Text style={[styles.quickAddLabel, { color: colors.textMuted }]}>
              Hızlı yürüyüş ekle (telefon yanında değilse):
            </Text>
            <View style={styles.quickAddRow}>
              {[
                { label: '+500 adım', delta: 500 },
                { label: '+1.000 adım', delta: 1000 },
                { label: '+2.500 adım', delta: 2500 },
              ].map((b) => (
                <Pressable
                  key={b.delta}
                  onPress={() => void handleAddManualSteps(b.delta)}
                  style={[
                    styles.quickAddBtn,
                    { backgroundColor: colors.inputBg, borderColor: colors.border },
                  ]}
                >
                  <Text style={[styles.quickAddBtnText, { color: colors.text }]}>{b.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          <Text style={[styles.msg, { color: colors.textSecondary }]}>{statusMessage}</Text>
        </View>
      </RevealView>

      {/* Metrics Row */}
      <RevealView delay={85}>
        <View style={styles.metricsRow}>
          <View style={[styles.metricCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Ionicons name="flame-outline" size={18} color={colors.primary} />
            <Text style={[styles.metricVal, { color: colors.text }]}>{calories} kcal</Text>
            <Text style={[styles.metricLbl, { color: colors.textMuted }]}>Tahmini enerji</Text>
          </View>
          <View style={[styles.metricCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Ionicons name="time-outline" size={18} color={colors.floTeal} />
            <Text style={[styles.metricVal, { color: colors.text }]}>{activeMin} dk</Text>
            <Text style={[styles.metricLbl, { color: colors.textMuted }]}>Aktif süre</Text>
          </View>
          <View style={[styles.metricCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Ionicons name="map-outline" size={18} color={colors.accent} />
            <Text style={[styles.metricVal, { color: colors.text }]}>{distanceKm.toFixed(2)} km</Text>
            <Text style={[styles.metricLbl, { color: colors.textMuted }]}>Mesafe</Text>
          </View>
        </View>
      </RevealView>

      {/* 7-Day Persistent Bar Chart */}
      <RevealView delay={115}>
        <EditorialSectionHeader title="Son 7 gün" subtitle="Günlük kaydedilen adımların" />
        <View
          style={[
            styles.chartCard,
            { backgroundColor: colors.cardElevated, borderColor: colors.border },
          ]}
        >
          <View style={styles.bars}>
            {weekDays.map((d) => {
              const max = Math.max(target, ...weekDays.map((x) => x.val), 1);
              const h = Math.min(100, (d.val / max) * 100);
              return (
                <View key={d.key} style={styles.barCol}>
                  <Text style={[styles.barVal, { color: colors.textMuted }]}>
                    {d.val >= 1000
                      ? `${(d.val / 1000).toFixed(1)}k`
                      : d.val > 0
                        ? String(d.val)
                        : '0'}
                  </Text>
                  <View style={[styles.barTrack, { backgroundColor: colors.border + '60' }]}>
                    <View
                      style={[
                        styles.barFill,
                        {
                          height: `${Math.max(d.val > 0 ? 6 : 0, h)}%`,
                          backgroundColor: d.isToday ? colors.floTeal : colors.primary,
                        },
                      ]}
                    />
                  </View>
                  <Text
                    style={[
                      styles.barDay,
                      { color: d.isToday ? colors.floTeal : colors.textMuted },
                    ]}
                  >
                    {d.label}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      </RevealView>
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  permCard: {
    padding: 16,
    borderRadius: 22,
    borderWidth: 1.2,
    marginBottom: 14,
    gap: 12,
  },
  permHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
  },
  permIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permTitle: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 16,
    marginBottom: 3,
  },
  permBody: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12.8,
    lineHeight: 18.5,
  },
  heroCard: {
    padding: 20,
    borderRadius: 26,
    borderWidth: 1,
    alignItems: 'center',
    marginBottom: 14,
    gap: 12,
  },
  ringWrap: {
    width: 186,
    height: 186,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  stepNumber: {
    fontSize: 32,
    fontFamily: Fonts.serifBold,
    includeFontPadding: false,
  },
  stepTarget: {
    fontSize: 11.5,
    fontFamily: Fonts.sansSemiBold,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  livePillText: {
    fontFamily: Fonts.sansBold,
    fontSize: 12,
  },
  goalRow: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
  },
  goalChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  goalChipText: {
    fontFamily: Fonts.sansBold,
    fontSize: 12,
  },
  quickAddWrap: {
    width: '100%',
    gap: 7,
    marginTop: 2,
  },
  quickAddLabel: {
    fontFamily: Fonts.sansMedium,
    fontSize: 11.5,
    textAlign: 'center',
  },
  quickAddRow: {
    flexDirection: 'row',
    gap: 8,
  },
  quickAddBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  quickAddBtnText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11.8,
  },
  msg: {
    fontSize: 12.2,
    fontFamily: Fonts.sansRegular,
    textAlign: 'center',
    lineHeight: 18,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  metricCard: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    gap: 4,
  },
  metricVal: {
    fontSize: 14,
    fontFamily: Fonts.sansBold,
  },
  metricLbl: {
    fontSize: 10.5,
    fontFamily: Fonts.sansMedium,
    textAlign: 'center',
  },
  chartCard: {
    padding: 18,
    borderRadius: 22,
    borderWidth: 1,
  },
  bars: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 152,
    paddingBottom: 6,
  },
  barCol: {
    alignItems: 'center',
    flex: 1,
  },
  barVal: {
    fontSize: 10,
    fontFamily: Fonts.sansMedium,
    marginBottom: 6,
  },
  barTrack: {
    width: 14,
    height: 98,
    borderRadius: 7,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  barFill: {
    width: '100%',
    borderRadius: 7,
  },
  barDay: {
    fontSize: 11.5,
    fontFamily: Fonts.sansSemiBold,
    marginTop: 7,
  },
});
