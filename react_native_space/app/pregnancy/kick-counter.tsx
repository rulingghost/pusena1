import React, { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { useAuth } from '@/src/contexts/AuthContext';
import { isMaleUser } from '@/src/utils/gender';
import { getWellnessData, setWellnessData } from '@/src/utils/wellnessStorage';
import { MedicalDisclaimer } from '@/src/components/MedicalDisclaimer';
import { EditorialEmptyState, EditorialScreen } from '@/src/components/ScreenShell';
import { PulseRippleButton } from '@/src/components/AnimatedVisuals';
import { RevealView, triggerHaptic } from '@/src/components/MotionKit';

const FEATURE_KEY = 'kick_history';

interface KickSession {
  id: string;
  date: string;
  count: number;
  durationMinutes: number;
}

export default function KickCounterScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const male = isMaleUser(user);

  const [kickCount, setKickCount] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [history, setHistory] = useState<KickSession[]>([]);
  const startTimeRef = useRef<number>(0);

  useEffect(() => {
    if (male) router.replace('/tabs/home');
  }, [male, router]);

  useEffect(() => {
    let active = true;
    getWellnessData<KickSession[]>(FEATURE_KEY, user?.id).then((saved) => {
      if (active && Array.isArray(saved)) setHistory(saved);
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (isActive && startTimeRef.current > 0) {
      interval = setInterval(() => {
        setSeconds(Math.max(0, Math.floor((Date.now() - startTimeRef.current) / 1000)));
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isActive]);

  const handleAddKick = () => {
    if (!isActive) {
      startTimeRef.current = Date.now();
      setIsActive(true);
    }
    const newCount = kickCount + 1;
    setKickCount(newCount);

    if (newCount >= 10) {
      setIsActive(false);
      const elapsedSec = Math.max(1, Math.floor((Date.now() - (startTimeRef.current || Date.now())) / 1000));
      const minutes = Math.max(1, Math.round(elapsedSec / 60));
      startTimeRef.current = 0;
      setSeconds(0);
      setKickCount(0);

      const session: KickSession = {
        id: Date.now().toString(),
        date: new Date().toLocaleDateString('tr-TR', {
          day: 'numeric',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        }),
        count: 10,
        durationMinutes: minutes,
      };
      const updated = [session, ...history];
      setHistory(updated);
      void setWellnessData(FEATURE_KEY, updated, user?.id);
      triggerHaptic('success');

      Alert.alert(
        'Seans tamamlandı',
        `Bebeğinizin 10 hareketi ${minutes} dakikada kaydedildi.`,
      );
    }
  };

  const handleReset = () => {
    triggerHaptic('selection');
    startTimeRef.current = 0;
    setIsActive(false);
    setKickCount(0);
    setSeconds(0);
  };

  const handleDeleteSession = (id: string) => {
    Alert.alert('Seansı sil', 'Bu seans kaydını silmek istiyor musunuz?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: () => {
          const updated = history.filter((h) => h.id !== id);
          setHistory(updated);
          void setWellnessData(FEATURE_KEY, updated, user?.id);
        },
      },
    ]);
  };

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  if (male) return null;

  return (
    <EditorialScreen
      kicker="10 hareket takibi"
      title="Tekme sayacı"
      subtitle="Bebeğinizin hareket ritmini sakin bir şekilde kaydedin"
    >
      <RevealView delay={25}>
        <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            Genellikle 28. haftadan sonra günde bir kez 10 hareketi izlemek önerilir. 10. harekette seans otomatik kaydedilir.
          </Text>
        </View>
      </RevealView>

      <View style={styles.counterSection}>
        <View style={[styles.timerPill, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Ionicons name="time-outline" size={16} color={colors.primary} />
          <Text style={[styles.timerText, { color: colors.text }]}>{formatTime(seconds)}</Text>
        </View>

        <PulseRippleButton
          label={`${kickCount} / 10`}
          sublabel="Hareket hissettiğinde dokun"
          icon="footsteps-outline"
          active={isActive}
          color={colors.primary}
          size={196}
          onPress={handleAddKick}
        />

        <Pressable
          style={[styles.resetBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={handleReset}
        >
          <Ionicons name="refresh-outline" size={16} color={colors.textSecondary} />
          <Text style={[styles.resetText, { color: colors.textSecondary }]}>Sıfırla</Text>
        </Pressable>
      </View>

      <Text style={[styles.historyTitle, { color: colors.text }]}>Geçmiş seanslar</Text>
      {history.length === 0 ? (
        <EditorialEmptyState
          icon="analytics-outline"
          title="Henüz kayıt yok"
          message="İlk hareket seansınızı başlattığınızda süreler burada listelenecek."
        />
      ) : (
        <View style={{ gap: 8 }}>
          {history.slice(0, 12).map((item) => (
            <View
              key={item.id}
              style={[styles.historyItem, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={[styles.checkCircle, { backgroundColor: colors.floTealLight }]}>
                  <Ionicons name="checkmark" size={16} color={colors.floTeal} />
                </View>
                <View>
                  <Text style={[styles.histDate, { color: colors.text }]}>{item.date}</Text>
                  <Text style={[styles.histSub, { color: colors.textMuted }]}>10 hareket tamamlandı</Text>
                </View>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={[styles.histPill, { backgroundColor: colors.accentLight }]}>
                  <Text style={[styles.histPillText, { color: colors.primary }]}>
                    {item.durationMinutes} dk
                  </Text>
                </View>
                <Pressable onPress={() => handleDeleteSession(item.id)} hitSlop={8}>
                  <Ionicons name="trash-outline" size={16} color={colors.textMuted} />
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      )}

      <MedicalDisclaimer variant="pregnancy" style={{ marginTop: 18 }} />
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  infoCard: {
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 12,
  },
  infoText: { flex: 1, fontFamily: Fonts.sansRegular, fontSize: 12.5, lineHeight: 18 },
  counterSection: { alignItems: 'center', marginVertical: 14, gap: 12 },
  timerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
  },
  timerText: { fontFamily: Fonts.sansBold, fontSize: 15 },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  resetText: { fontFamily: Fonts.sansSemiBold, fontSize: 12.5 },
  historyTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 19, marginTop: 10, marginBottom: 10 },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
  },
  checkCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  histDate: { fontFamily: Fonts.sansBold, fontSize: 13.5 },
  histSub: { fontFamily: Fonts.sansRegular, fontSize: 11.5, marginTop: 1 },
  histPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  histPillText: { fontFamily: Fonts.sansBold, fontSize: 12 },
});
