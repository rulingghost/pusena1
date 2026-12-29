import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Pedometer } from 'expo-sensors';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { EditorialScreen, EditorialSectionHeader } from '@/src/components/ScreenShell';
import { RevealView } from '@/src/components/MotionKit';

const TARGET = 8000;
const DAY_MS = 24 * 60 * 60 * 1000;

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

const DAY_LABELS = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

export default function ActivityTrackerScreen() {
  const { colors } = useTheme();

  const [available, setAvailable] = useState<boolean | null>(null);
  const [steps, setSteps] = useState(0);
  const [week, setWeek] = useState<Array<{ label: string; val: number; isToday: boolean }>>([]);
  const [message, setMessage] = useState('Telefon adım verisi okunuyor...');

  useEffect(() => {
    let sub: { remove: () => void } | undefined;
    let cancelled = false;

    (async () => {
      const ok = await Pedometer.isAvailableAsync().catch(() => false);
      if (cancelled) return;
      if (!ok) {
        setAvailable(false);
        setSteps(0);
        setWeek([]);
        setMessage('Bu cihazda adım sensörü bulunamadı veya izin verilmedi. Gerçek veri olmadan değer 0 gösterilir.');
        return;
      }
      setAvailable(true);

      const todayStart = startOfDay(new Date());
      const todayEnd = new Date();
      try {
        const today = await Pedometer.getStepCountAsync(todayStart, todayEnd);
        if (!cancelled) setSteps(today.steps ?? 0);
      } catch {
        if (!cancelled) {
          setSteps(0);
          setMessage('Adım geçmişi okunamadı (iOS Hareket veya Android Etkinlik izni gerekir). Değer 0 gösterilir.');
        }
      }

      const days: Array<{ label: string; val: number; isToday: boolean }> = [];
      for (let i = 6; i >= 0; i--) {
        const dayStart = new Date(todayStart.getTime() - i * DAY_MS);
        const dayEnd = i === 0 ? new Date() : new Date(dayStart.getTime() + DAY_MS - 1);
        let val = 0;
        try {
          const r = await Pedometer.getStepCountAsync(dayStart, dayEnd);
          val = r.steps ?? 0;
        } catch {
          val = 0;
        }
        days.push({
          label: DAY_LABELS[dayStart.getDay()],
          val,
          isToday: i === 0,
        });
      }
      if (!cancelled) {
        setWeek(days);
        setMessage('Veri doğrudan cihaz adım sayacından okunur. Sağlık uygulaması bağlı olmayan bazı Android cihazlar 0 döndürebilir.');
      }

      sub = Pedometer.watchStepCount((result) => {
        setSteps((s) => s + (result.steps || 0));
      });
    })();

    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, []);

  const percent = Math.min(100, Math.round((steps / TARGET) * 100));
  const distanceKm = steps > 0 ? (steps * 0.7) / 1000 : 0;
  const calories = steps > 0 ? Math.round(steps * 0.04) : 0;
  const activeMin = steps > 0 ? Math.round(steps / 100) : 0;

  return (
    <EditorialScreen
      kicker="Günlük hareket"
      title="Aktivite ve adım"
      subtitle={
        available === false
          ? 'Sensör kullanılamıyor'
          : Platform.OS === 'ios'
            ? 'Hareket ve fitness verisi'
            : 'Cihaz adım sayacı'
      }
    >
      <RevealView delay={30}>
        <View style={[styles.heroCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
          <View
            style={[
              styles.stepRing,
              {
                borderColor: colors.floTeal,
                backgroundColor: colors.floTeal + '12',
              },
            ]}
          >
            <Ionicons name="footsteps-outline" size={28} color={colors.floTeal} />
            <Text style={[styles.stepNumber, { color: colors.text }]}>{steps.toLocaleString('tr-TR')}</Text>
            <Text style={[styles.stepTarget, { color: colors.textMuted }]}>
              Hedef {TARGET.toLocaleString('tr-TR')}
            </Text>
          </View>

          <View style={styles.progressTrackWrap}>
            <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
              <View
                style={[styles.progressFill, { width: `${percent}%`, backgroundColor: colors.floTeal }]}
              />
            </View>
            <Text style={[styles.stepStatus, { color: colors.floTeal }]}>
              {available === false ? 'Kaynak yok · 0 adım' : `Günlük hedefin %${percent}’i`}
            </Text>
          </View>

          <Text style={[styles.msg, { color: colors.textSecondary }]}>{message}</Text>
        </View>
      </RevealView>

      <RevealView delay={70}>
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
            <Text style={[styles.metricLbl, { color: colors.textMuted }]}>~0,7 m/adım</Text>
          </View>
        </View>
      </RevealView>

      <RevealView delay={110}>
        <EditorialSectionHeader title="Son 7 gün" />
        <View style={[styles.chartCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
          {week.length === 0 ? (
            <Text style={[styles.emptyChart, { color: colors.textMuted }]}>
              Grafik için adım geçmişi okunamadı; tahmini çubuk gösterilmez.
            </Text>
          ) : (
            <View style={styles.bars}>
              {week.map((d, i) => {
                const max = Math.max(TARGET, ...week.map((x) => x.val), 1);
                const h = Math.min(100, (d.val / max) * 100);
                return (
                  <View key={i} style={styles.barCol}>
                    <Text style={[styles.barVal, { color: colors.textMuted }]}>
                      {d.val > 0 ? `${Math.round(d.val / 100) / 10}k` : '0'}
                    </Text>
                    <View style={[styles.barTrack, { backgroundColor: colors.border + '60' }]}>
                      <View
                        style={[
                          styles.barFill,
                          {
                            height: `${Math.max(d.val > 0 ? 5 : 0, h)}%`,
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
          )}
        </View>
      </RevealView>
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    padding: 22,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    marginBottom: 14,
  },
  stepRing: {
    width: 172,
    height: 172,
    borderRadius: 86,
    borderWidth: 3.5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  stepNumber: {
    fontSize: 32,
    fontFamily: Fonts.serifBold,
    marginTop: 2,
  },
  stepTarget: {
    fontSize: 11.5,
    fontFamily: Fonts.sansSemiBold,
  },
  progressTrackWrap: {
    alignSelf: 'stretch',
    marginTop: 18,
    gap: 7,
    alignItems: 'center',
  },
  progressTrack: {
    width: '100%',
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  stepStatus: {
    fontSize: 13.5,
    fontFamily: Fonts.sansBold,
  },
  msg: {
    fontSize: 12.5,
    fontFamily: Fonts.sansRegular,
    textAlign: 'center',
    marginTop: 10,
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
  emptyChart: {
    fontSize: 13,
    fontFamily: Fonts.sansRegular,
    lineHeight: 19,
    textAlign: 'center',
    paddingVertical: 12,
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
