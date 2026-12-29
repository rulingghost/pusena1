import React, { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { useAuth } from '@/src/contexts/AuthContext';
import { isMaleUser } from '@/src/utils/gender';
import { getWellnessData, setWellnessData } from '@/src/utils/wellnessStorage';
import { localDateKey } from '@/src/utils/dateOnly';
import { MedicalDisclaimer } from '@/src/components/MedicalDisclaimer';
import { EditorialEmptyState, EditorialScreen } from '@/src/components/ScreenShell';
import { RevealView, triggerHaptic } from '@/src/components/MotionKit';

const FEATURE_KEY = 'baby_feeding_history';

interface FeedSession {
  id: string;
  type: 'breast_left' | 'breast_right' | 'bottle';
  durationSeconds?: number;
  amountMl?: number;
  startedAt: string;
  endedAt: string;
}

function formatWhen(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export default function FeedingTimerScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const male = isMaleUser(user);

  const [activeSide, setActiveSide] = useState<'left' | 'right' | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [bottleAmount, setBottleAmount] = useState('90');
  const [history, setHistory] = useState<FeedSession[]>([]);
  const [loaded, setLoaded] = useState(false);
  const startedAtRef = useRef<string | null>(null);
  const startedAtTimestampRef = useRef<number>(0);

  useEffect(() => {
    if (male) router.replace('/tabs/home');
  }, [male, router]);

  useEffect(() => {
    let active = true;
    setLoaded(false);
    getWellnessData<FeedSession[]>(FEATURE_KEY, user?.id).then((saved) => {
      if (!active) return;
      setHistory(Array.isArray(saved) ? saved : []);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

  useEffect(() => {
    if (!loaded) return;
    void setWellnessData(FEATURE_KEY, history, user?.id);
  }, [history, loaded, user?.id]);

  useEffect(() => {
    if (activeSide === null || startedAtTimestampRef.current === 0) return;
    const interval = setInterval(() => {
      setSeconds(Math.max(0, Math.floor((Date.now() - startedAtTimestampRef.current) / 1000)));
    }, 1000);
    return () => clearInterval(interval);
  }, [activeSide]);

  const finishSide = (side: 'left' | 'right') => {
    const endedAt = new Date().toISOString();
    const startMs = startedAtTimestampRef.current || Date.now();
    const durationSeconds = Math.max(1, Math.floor((Date.now() - startMs) / 1000));
    setHistory((prev) => [
      {
        id: `${Date.now()}`,
        type: side === 'left' ? 'breast_left' : 'breast_right',
        durationSeconds,
        startedAt: startedAtRef.current || endedAt,
        endedAt,
      },
      ...prev,
    ]);
    setActiveSide(null);
    setSeconds(0);
    startedAtRef.current = null;
    startedAtTimestampRef.current = 0;
  };

  const toggleSide = (side: 'left' | 'right') => {
    triggerHaptic('medium');
    if (activeSide === side) {
      finishSide(side);
      return;
    }
    if (activeSide && activeSide !== side) {
      finishSide(activeSide);
    }
    startedAtRef.current = new Date().toISOString();
    startedAtTimestampRef.current = Date.now();
    setActiveSide(side);
    setSeconds(0);
  };

  const handleAddBottle = () => {
    const ml = parseInt(bottleAmount, 10);
    if (Number.isNaN(ml) || ml <= 0) {
      Alert.alert('Eksik bilgi', 'Geçerli bir mililitre değeri girin.');
      return;
    }
    const now = new Date().toISOString();
    setHistory((prev) => [
      { id: `${Date.now()}`, type: 'bottle', amountMl: ml, startedAt: now, endedAt: now },
      ...prev,
    ]);
    triggerHaptic('success');
    Alert.alert('Kaydedildi', `${ml} ml biberon kaydı eklendi.`);
  };

  const deleteSession = (id: string) => {
    Alert.alert('Kaydı sil', 'Bu beslenme kaydı silinsin mi?', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => setHistory((prev) => prev.filter((x) => x.id !== id)) },
    ]);
  };

  const formatTimer = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };

  const todayIso = localDateKey();
  const todaySessions = history.filter((h) => localDateKey(new Date(h.endedAt || h.startedAt)) === todayIso);
  const todayBreastMin = Math.round(
    todaySessions.filter((h) => h.type !== 'bottle').reduce((s, h) => s + (h.durationSeconds || 0), 0) / 60,
  );
  const todayMl = todaySessions.filter((h) => h.type === 'bottle').reduce((s, h) => s + (h.amountMl || 0), 0);

  if (male) return null;

  return (
    <EditorialScreen
      kicker="Günlük beslenme"
      title="Emzirme ve biberon"
      subtitle={`Bugün: ${todaySessions.length} kayıt · ${todayBreastMin} dk · ${todayMl} ml`}
    >
      <RevealView delay={25}>
        <View style={[styles.timerCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.timerLabel, { color: colors.textMuted }]}>
            {activeSide === 'left'
              ? 'Sol göğüs aktif — durdurunca kaydedilir'
              : activeSide === 'right'
                ? 'Sağ göğüs aktif — durdurunca kaydedilir'
                : 'Hazır'}
          </Text>
          <Text style={[styles.bigTimerText, { color: colors.primary }]}>{formatTimer(seconds)}</Text>

          <View style={styles.breastButtonsRow}>
            {(['left', 'right'] as const).map((side) => {
              const active = activeSide === side;
              return (
                <Pressable
                  key={side}
                  style={[
                    styles.breastBtn,
                    {
                      backgroundColor: active ? colors.primary : colors.inputBg,
                      borderColor: active ? colors.primaryDark : colors.border,
                    },
                  ]}
                  onPress={() => toggleSide(side)}
                >
                  <Ionicons
                    name={active ? 'stop-circle-outline' : 'heart-outline'}
                    size={26}
                    color={active ? '#FFFFFF' : colors.primary}
                  />
                  <Text style={[styles.breastBtnText, { color: active ? '#FFFFFF' : colors.text }]}>
                    {active ? 'Kaydet ve durdur' : side === 'left' ? 'Sol göğüs' : 'Sağ göğüs'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </RevealView>

      <RevealView delay={55}>
        <View style={[styles.bottleCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.bottleTop}>
            <Ionicons name="beaker-outline" size={20} color={colors.floTeal} />
            <Text style={[styles.bottleTitle, { color: colors.text }]}>Biberon veya sağılmış süt</Text>
          </View>
          <View style={styles.bottleInputRow}>
            <TextInput
              style={[styles.bottleInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.inputBg }]}
              keyboardType="numeric"
              value={bottleAmount}
              onChangeText={setBottleAmount}
            />
            <Text style={[styles.mlLabel, { color: colors.textSecondary }]}>ml</Text>
            <Pressable style={[styles.saveBottleBtn, { backgroundColor: colors.floTeal }]} onPress={handleAddBottle}>
              <Text style={styles.saveBottleText}>Kaydet</Text>
            </Pressable>
          </View>
        </View>
      </RevealView>

      <Text style={[styles.histTitle, { color: colors.text }]}>Kayıtlar ({history.length})</Text>
      {!loaded ? (
        <Text style={[styles.muted, { color: colors.textMuted }]}>Yükleniyor...</Text>
      ) : history.length === 0 ? (
        <EditorialEmptyState
          icon="time-outline"
          title="Henüz beslenme kaydı yok"
          message="Sol veya sağ göğüs sayacını durdurduğunuzda ya da biberon eklediğinizde burada saklanır."
        />
      ) : (
        <View style={{ gap: 8 }}>
          {history.map((item) => {
            const isLeft = item.type === 'breast_left';
            const isRight = item.type === 'breast_right';
            return (
              <View
                key={item.id}
                style={[styles.histCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, flex: 1 }}>
                  <View
                    style={[
                      styles.histIcon,
                      { backgroundColor: item.type === 'bottle' ? colors.floTealLight : colors.accentLight },
                    ]}
                  >
                    <Ionicons
                      name={item.type === 'bottle' ? 'beaker-outline' : 'heart-outline'}
                      size={18}
                      color={item.type === 'bottle' ? colors.floTeal : colors.primary}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.histLabel, { color: colors.text }]}>
                      {isLeft ? 'Sol göğüs' : isRight ? 'Sağ göğüs' : `${item.amountMl} ml biberon`}
                    </Text>
                    <Text style={[styles.histTime, { color: colors.textMuted }]}>{formatWhen(item.endedAt)}</Text>
                  </View>
                </View>
                {item.durationSeconds != null && (
                  <View style={[styles.durPill, { backgroundColor: colors.accentLight }]}>
                    <Text style={[styles.durText, { color: colors.primary }]}>
                      {Math.max(1, Math.round(item.durationSeconds / 60))} dk
                    </Text>
                  </View>
                )}
                <Pressable onPress={() => deleteSession(item.id)} hitSlop={8} style={{ marginLeft: 8 }}>
                  <Ionicons name="trash-outline" size={17} color={colors.textMuted} />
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
  timerCard: { padding: 20, borderRadius: 24, borderWidth: 1, alignItems: 'center', marginBottom: 14 },
  timerLabel: { fontFamily: Fonts.sansSemiBold, fontSize: 12.5, textAlign: 'center' },
  bigTimerText: { fontFamily: Fonts.serifSemiBold, fontSize: 48, marginVertical: 10 },
  breastButtonsRow: { flexDirection: 'row', gap: 12, width: '100%', marginTop: 6 },
  breastBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 18,
    borderWidth: 1.4,
    gap: 6,
  },
  breastBtnText: { fontFamily: Fonts.sansBold, fontSize: 13.5, textAlign: 'center' },
  bottleCard: { padding: 16, borderRadius: 20, borderWidth: 1, marginBottom: 18 },
  bottleTop: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  bottleTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 16 },
  bottleInputRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bottleInput: {
    width: 78,
    height: 46,
    borderRadius: 13,
    borderWidth: 1,
    paddingHorizontal: 10,
    fontFamily: Fonts.sansBold,
    fontSize: 16,
    textAlign: 'center',
  },
  mlLabel: { fontFamily: Fonts.sansSemiBold, fontSize: 14 },
  saveBottleBtn: { flex: 1, paddingVertical: 13, borderRadius: 14, alignItems: 'center' },
  saveBottleText: { fontFamily: Fonts.sansBold, color: '#FFFFFF', fontSize: 14 },
  histTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 19, marginBottom: 10 },
  muted: { fontFamily: Fonts.sansRegular, fontSize: 13 },
  histCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    borderRadius: 17,
    borderWidth: 1,
  },
  histIcon: { width: 38, height: 38, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  histLabel: { fontFamily: Fonts.sansBold, fontSize: 14 },
  histTime: { fontFamily: Fonts.sansRegular, fontSize: 12, marginTop: 1 },
  durPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  durText: { fontFamily: Fonts.sansBold, fontSize: 12 },
});
