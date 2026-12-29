import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { useAuth } from '@/src/contexts/AuthContext';
import { isMaleUser } from '@/src/utils/gender';
import { getWellnessData, setWellnessData } from '@/src/utils/wellnessStorage';
import { MedicalDisclaimer } from '@/src/components/MedicalDisclaimer';
import { EditorialEmptyState, EditorialScreen } from '@/src/components/ScreenShell';
import { PulseRippleButton } from '@/src/components/AnimatedVisuals';
import { RevealView, triggerHaptic } from '@/src/components/MotionKit';

interface Contraction {
  id: string;
  startTime: number;
  durationSeconds: number;
  intervalMinutes?: number;
}

const FEATURE_KEY = 'contraction_history';

export default function ContractionTimerScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const male = isMaleUser(user);

  const [isContracting, setIsContracting] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [contractions, setContractions] = useState<Contraction[]>([]);
  const startedAt = useRef(0);

  useEffect(() => {
    if (male) router.replace('/tabs/home');
  }, [male, router]);

  useEffect(() => {
    let active = true;
    getWellnessData<Contraction[]>(FEATURE_KEY, user?.id).then((saved) => {
      if (!active || !saved) return;
      const dayAgo = Date.now() - 36 * 60 * 60 * 1000;
      setContractions(saved.filter((c) => c.startTime >= dayAgo).slice(0, 80));
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (isContracting && startedAt.current > 0) {
      activateKeepAwakeAsync().catch(() => {});
      interval = setInterval(() => {
        setSeconds(Math.max(0, Math.floor((Date.now() - startedAt.current) / 1000)));
      }, 1000);
    } else {
      deactivateKeepAwake();
    }
    return () => {
      if (interval) clearInterval(interval);
      deactivateKeepAwake();
    };
  }, [isContracting]);

  const persist = (updated: Contraction[]) => {
    setContractions(updated);
    void setWellnessData(FEATURE_KEY, updated, user?.id);
  };

  const lastHour = useMemo(() => {
    const from = Date.now() - 60 * 60 * 1000;
    return contractions.filter((c) => c.startTime >= from);
  }, [contractions]);

  const avgDuration = lastHour.length
    ? Math.round(lastHour.reduce((a, c) => a + c.durationSeconds, 0) / lastHour.length)
    : 0;
  const intervals = lastHour
    .map((c) => c.intervalMinutes)
    .filter((n): n is number => n != null && n > 0);
  const avgInterval = intervals.length
    ? Math.round(intervals.reduce((a, b) => a + b, 0) / intervals.length)
    : 0;

  const rule511 =
    lastHour.length >= 6 &&
    avgDuration >= 45 &&
    avgInterval > 0 &&
    avgInterval <= 5;

  const handleToggle = () => {
    if (!isContracting) {
      startedAt.current = Date.now();
      setSeconds(0);
      setIsContracting(true);
      return;
    }
    setIsContracting(false);
    const startTime = startedAt.current || Date.now();
    const durationSeconds = Math.max(1, Math.floor((Date.now() - startTime) / 1000));
    startedAt.current = 0;
    setSeconds(0);

    let intervalMins: number | undefined;
    if (contractions.length > 0) {
      intervalMins = Math.max(0, Math.round((startTime - contractions[0].startTime) / 60000));
    }
    const item: Contraction = {
      id: startTime.toString(),
      startTime,
      durationSeconds,
      intervalMinutes: intervalMins,
    };
    persist([item, ...contractions].slice(0, 80));

    if (intervalMins != null && intervalMins <= 5 && durationSeconds >= 45) {
      Alert.alert(
        'Sık ve düzenli kasılma',
        'Bu bir tanı değildir. 5-1-1 kuralı (yaklaşık 5 dk ara, en az 45-60 sn süre, 1 saat boyunca) durumunda hekiminizi veya doğum servisinizi arayın.',
      );
    }
  };

  const handleClear = () => {
    triggerHaptic('light');
    Alert.alert('Kayıtları temizle', 'Son 36 saatin kasılma listesi silinecek.', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => persist([]) },
    ]);
  };

  const formatSecs = (s: number) => {
    const mins = Math.floor(s / 60);
    const rem = s % 60;
    return `${mins > 0 ? `${mins} dk ` : ''}${rem} sn`;
  };

  if (male) return null;

  return (
    <EditorialScreen
      kicker="5-1-1 takibi"
      title="Kasılma sayacı"
      subtitle="Süre ve aralıkları ekran açıkken kaydeder"
      rightAction={
        contractions.length > 0 ? (
          <Pressable
            onPress={handleClear}
            style={[styles.iconBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <Ionicons name="trash-outline" size={18} color="#B94A48" />
          </Pressable>
        ) : undefined
      }
    >
      <RevealView delay={25}>
        <View style={[styles.infoBanner, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Ionicons name="information-circle-outline" size={19} color={colors.primary} />
          <Text style={[styles.infoBannerText, { color: colors.textSecondary }]}>
            Kasılma başlayınca basın, bitince tekrar dokunun. Kayıt sırasında ekran otomatik açık kalır.
          </Text>
        </View>
      </RevealView>

      <View style={styles.statsRow}>
        <View style={[styles.stat, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.statVal, { color: colors.primary }]}>{lastHour.length}</Text>
          <Text style={[styles.statLbl, { color: colors.textMuted }]}>Son 1 saat</Text>
        </View>
        <View style={[styles.stat, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.statVal, { color: colors.floTeal }]}>
            {avgDuration ? formatSecs(avgDuration) : '—'}
          </Text>
          <Text style={[styles.statLbl, { color: colors.textMuted }]}>Ort. süre</Text>
        </View>
        <View style={[styles.stat, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.statVal, { color: colors.text }]}>
            {avgInterval ? `${avgInterval} dk` : '—'}
          </Text>
          <Text style={[styles.statLbl, { color: colors.textMuted }]}>Ort. aralık</Text>
        </View>
      </View>

      {rule511 && (
        <View style={styles.warn}>
          <Ionicons name="alert-circle-outline" size={18} color="#B94A48" />
          <Text style={styles.warnText}>
            5-1-1 eşiğine yaklaşıyorsunuz. Hekiminizle veya doğum servisiyle iletişime geçmeyi düşünün.
          </Text>
        </View>
      )}

      <View style={styles.centerAction}>
        <PulseRippleButton
          label={isContracting ? `${seconds} sn` : 'Başladı'}
          sublabel={isContracting ? 'Bitince dokun' : 'Kasılmayı kaydet'}
          icon={isContracting ? 'stop-outline' : 'play-outline'}
          active={isContracting}
          color={isContracting ? '#B94A48' : colors.primary}
          size={196}
          onPress={handleToggle}
        />
      </View>

      <Text style={[styles.tableTitle, { color: colors.text }]}>Son 36 saat</Text>
      {contractions.length === 0 ? (
        <EditorialEmptyState
          icon="timer-outline"
          title="Henüz kasılma kaydı yok"
          message="Yukarıdaki düğmeye basarak kasılma sürelerini ve aralıklarını kaydetmeye başlayabilirsiniz."
        />
      ) : (
        <View style={{ gap: 8 }}>
          {contractions.map((item, idx) => {
            const hot = item.durationSeconds >= 45 && (item.intervalMinutes ?? 99) <= 5;
            return (
              <View
                key={item.id}
                style={[
                  styles.rowItem,
                  {
                    backgroundColor: colors.card,
                    borderColor: hot ? '#B94A48' : colors.border,
                  },
                ]}
              >
                <View>
                  <Text style={[styles.rowTime, { color: colors.text }]}>
                    {new Date(item.startTime).toLocaleTimeString('tr-TR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Text>
                  <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                    #{contractions.length - idx}
                  </Text>
                </View>
                <View style={styles.statsRight}>
                  <Text style={[styles.rowVal, { color: colors.primary }]}>
                    {formatSecs(item.durationSeconds)}
                  </Text>
                  {item.intervalMinutes != null && (
                    <Text style={[styles.rowValSub, { color: colors.floTeal }]}>
                      {item.intervalMinutes} dk ara
                    </Text>
                  )}
                </View>
                <Pressable
                  onPress={() => persist(contractions.filter((c) => c.id !== item.id))}
                  hitSlop={8}
                >
                  <Ionicons name="close" size={17} color={colors.textMuted} />
                </Pressable>
              </View>
            );
          })}
        </View>
      )}

      <MedicalDisclaimer variant="pregnancy" style={{ marginTop: 18 }} />
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoBanner: {
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 12,
  },
  infoBannerText: { flex: 1, fontFamily: Fonts.sansRegular, fontSize: 12.5, lineHeight: 18 },
  statsRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  stat: { flex: 1, padding: 12, borderRadius: 16, borderWidth: 1, alignItems: 'center' },
  statVal: { fontFamily: Fonts.serifSemiBold, fontSize: 18 },
  statLbl: { fontFamily: Fonts.sansMedium, fontSize: 11, marginTop: 2 },
  warn: {
    flexDirection: 'row',
    gap: 8,
    padding: 13,
    borderRadius: 14,
    marginTop: 8,
    backgroundColor: 'rgba(185,74,72,0.1)',
    alignItems: 'center',
  },
  warnText: { flex: 1, fontFamily: Fonts.sansSemiBold, color: '#B94A48', fontSize: 12.5, lineHeight: 18 },
  centerAction: { alignItems: 'center', marginVertical: 14 },
  tableTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 19, marginTop: 6, marginBottom: 10 },
  rowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
  },
  rowTime: { fontFamily: Fonts.sansBold, fontSize: 15 },
  rowSub: { fontFamily: Fonts.sansMedium, fontSize: 11.5, marginTop: 1 },
  statsRight: { flex: 1, alignItems: 'flex-end', gap: 2 },
  rowVal: { fontFamily: Fonts.sansBold, fontSize: 13 },
  rowValSub: { fontFamily: Fonts.sansSemiBold, fontSize: 12 },
});
