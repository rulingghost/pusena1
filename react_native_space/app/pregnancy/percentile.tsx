import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { useAuth } from '@/src/contexts/AuthContext';
import { isMaleUser } from '@/src/utils/gender';
import { getWellnessData, setWellnessData } from '@/src/utils/wellnessStorage';
import { DatePickerModal } from '@/src/components/DatePickerModal';
import { computeGrowth, type Sex } from '@/src/data/whoGrowth';
import { ageInDays, loadBabyProfile, saveBabyProfile, type BabyProfile } from '@/src/data/babyProfile';
import { localDateKey } from '@/src/utils/dateOnly';
import { EditorialEmptyState, EditorialScreen } from '@/src/components/ScreenShell';
import { RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

const FEATURE_KEY = 'baby_growth_records';

interface GrowthRecord {
  id: string;
  date: string;
  ageMonths: number;
  weightKg: number;
  heightCm: number;
  headCm: number;
  weightPercentile: number | null;
  lengthPercentile: number | null;
  headPercentile: number | null;
  band: string;
}

export default function PercentileScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const male = isMaleUser(user);

  const [profile, setProfile] = useState<BabyProfile>({ birthDate: null, sex: 'unknown' });
  const [records, setRecords] = useState<GrowthRecord[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [showBirthPicker, setShowBirthPicker] = useState(false);
  const [inWeight, setInWeight] = useState('');
  const [inHeight, setInHeight] = useState('');
  const [inHead, setInHead] = useState('');

  useEffect(() => {
    if (male) router.replace('/tabs/home');
  }, [male, router]);

  useEffect(() => {
    let active = true;
    setLoaded(false);
    Promise.all([
      loadBabyProfile(user?.id),
      getWellnessData<GrowthRecord[]>(FEATURE_KEY, user?.id),
    ]).then(([p, saved]) => {
      if (!active) return;
      setProfile(p);
      setRecords(Array.isArray(saved) ? saved : []);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

  useEffect(() => {
    if (!loaded) return;
    void setWellnessData(FEATURE_KEY, records, user?.id);
  }, [records, loaded, user?.id]);

  const days = ageInDays(profile.birthDate);
  const ageMonths = days == null ? null : Math.round((days / 30.4375) * 10) / 10;

  const handleAdd = () => {
    const w = parseFloat(inWeight.replace(',', '.'));
    const h = parseFloat(inHeight.replace(',', '.'));
    const hd = parseFloat(inHead.replace(',', '.'));
    if (!profile.birthDate || profile.sex === 'unknown') {
      Alert.alert('Eksik profil', 'Önce doğum tarihi ve cinsiyet seçin.');
      return;
    }
    if (ageMonths == null || ageMonths > 24) {
      Alert.alert('Yaş aralığı', 'Bu tablo 0–24 ay DSÖ standartları içindir.');
      return;
    }
    if (Number.isNaN(w) || w < 1 || w > 25 || Number.isNaN(h) || h < 40 || h > 100) {
      Alert.alert('Geçersiz ölçüm', 'Kilo ve boy değerlerini kontrol edin.');
      return;
    }
    const result = computeGrowth({
      sex: profile.sex as Sex,
      ageMonths,
      weightKg: w,
      heightCm: h,
      headCm: Number.isNaN(hd) ? undefined : hd,
    });
    const rec: GrowthRecord = {
      id: `${Date.now()}`,
      date: new Date().toISOString(),
      ageMonths,
      weightKg: w,
      heightCm: h,
      headCm: Number.isNaN(hd) ? 0 : hd,
      weightPercentile: result.weightPercentile,
      lengthPercentile: result.lengthPercentile,
      headPercentile: result.headPercentile,
      band: result.band,
    };
    setRecords((prev) => [rec, ...prev]);
    setInWeight('');
    setInHeight('');
    setInHead('');
    triggerHaptic('success');
    Alert.alert('Kaydedildi', result.note);
  };

  const latest = records[0];
  const latestResult =
    latest && profile.sex !== 'unknown'
      ? computeGrowth({
          sex: profile.sex as Sex,
          ageMonths: latest.ageMonths,
          weightKg: latest.weightKg,
          heightCm: latest.heightCm,
          headCm: latest.headCm || undefined,
        })
      : null;

  if (male) return null;

  return (
    <EditorialScreen
      kicker="DSÖ 2006 eğrileri"
      title="Büyüme ve persentil"
      subtitle="Yalnızca girdiğiniz gerçek ölçümlere göre hesaplanır"
    >
      <RevealView delay={25}>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Bebek profili</Text>
          <Pressable
            style={[styles.rowBtn, { borderBottomColor: colors.border }]}
            onPress={() => setShowBirthPicker(true)}
          >
            <Text style={[styles.rowLbl, { color: colors.textSecondary }]}>Doğum tarihi</Text>
            <Text style={[styles.rowVal, { color: colors.text }]}>
              {profile.birthDate
                ? `${new Date(profile.birthDate + 'T00:00:00').toLocaleDateString('tr-TR')} (${ageMonths ?? '—'} ay)`
                : 'Seçin'}
            </Text>
          </Pressable>
          <View style={styles.sexRow}>
            {(['girl', 'boy'] as const).map((s) => {
              const sel = profile.sex === s;
              return (
                <Pressable
                  key={s}
                  style={[
                    styles.sexChip,
                    {
                      backgroundColor: sel ? colors.floTeal : colors.inputBg,
                      borderColor: sel ? colors.floTeal : colors.border,
                    },
                  ]}
                  onPress={async () => {
                    triggerHaptic('selection');
                    const next = { ...profile, sex: s };
                    setProfile(next);
                    await saveBabyProfile(next, user?.id);
                  }}
                >
                  <Text style={[styles.sexText, { color: sel ? '#FFFFFF' : colors.text }]}>
                    {s === 'girl' ? 'Kız' : 'Erkek'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </RevealView>

      {latest && latestResult ? (
        <RevealView delay={50}>
          <View style={[styles.summaryCard, { backgroundColor: colors.floTealLight, borderColor: colors.floTeal + '40' }]}>
            <Text style={[styles.sumLabel, { color: colors.floTeal }]}>Son ölçüm · {latest.ageMonths} ay</Text>
            <Text style={[styles.sumWeight, { color: colors.text }]}>{latest.weightKg} kg</Text>
            <Text style={[styles.note, { color: colors.textSecondary }]}>{latestResult.note}</Text>
            <View style={styles.statsRow}>
              <View style={[styles.statBox, { backgroundColor: colors.card }]}>
                <Text style={[styles.statVal, { color: colors.floTeal }]}>
                  {latest.weightPercentile != null ? `${latest.weightPercentile}.p` : '—'}
                </Text>
                <Text style={[styles.statLbl, { color: colors.textMuted }]}>Kilo</Text>
              </View>
              <View style={[styles.statBox, { backgroundColor: colors.card }]}>
                <Text style={[styles.statVal, { color: colors.floTeal }]}>
                  {latest.lengthPercentile != null ? `${latest.lengthPercentile}.p` : '—'}
                </Text>
                <Text style={[styles.statLbl, { color: colors.textMuted }]}>Boy</Text>
              </View>
              <View style={[styles.statBox, { backgroundColor: colors.card }]}>
                <Text style={[styles.statVal, { color: colors.primary }]}>
                  {latest.headPercentile != null ? `${latest.headPercentile}.p` : '—'}
                </Text>
                <Text style={[styles.statLbl, { color: colors.textMuted }]}>Baş çevresi</Text>
              </View>
            </View>
          </View>
        </RevealView>
      ) : (
        <EditorialEmptyState
          icon="stats-chart-outline"
          title="Ölçüm bekleniyor"
          message="Doğum tarihi, cinsiyet ve ilk ölçüm girildiğinde DSÖ persentil bandı burada hesaplanır."
        />
      )}

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>Bugünün ölçümü</Text>
        <View style={styles.inputsRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.inpLabel, { color: colors.textMuted }]}>Kilo (kg)</Text>
            <TextInput
              style={[styles.inp, { color: colors.text, borderColor: colors.border, backgroundColor: colors.inputBg }]}
              keyboardType="decimal-pad"
              value={inWeight}
              onChangeText={setInWeight}
              placeholder="3.6"
              placeholderTextColor={colors.textMuted}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.inpLabel, { color: colors.textMuted }]}>Boy (cm)</Text>
            <TextInput
              style={[styles.inp, { color: colors.text, borderColor: colors.border, backgroundColor: colors.inputBg }]}
              keyboardType="decimal-pad"
              value={inHeight}
              onChangeText={setInHeight}
              placeholder="52"
              placeholderTextColor={colors.textMuted}
            />
          </View>
        </View>
        <Text style={[styles.inpLabel, { color: colors.textMuted }]}>Baş çevresi (cm, isteğe bağlı)</Text>
        <TextInput
          style={[styles.inp, { color: colors.text, borderColor: colors.border, backgroundColor: colors.inputBg, marginBottom: 14 }]}
          keyboardType="decimal-pad"
          value={inHead}
          onChangeText={setInHead}
          placeholder="35.5"
          placeholderTextColor={colors.textMuted}
        />
        <SpringButton title="Persentili hesapla ve kaydet" icon="calculator-outline" onPress={handleAdd} />
      </View>

      {records.map((r) => (
        <View key={r.id} style={[styles.tableRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowWeight, { color: colors.text }]}>
              {r.weightKg} kg · {r.heightCm} cm · {r.ageMonths} ay
            </Text>
            <Text style={[styles.rowHead, { color: colors.textMuted }]}>
              {new Date(r.date).toLocaleDateString('tr-TR')} · kilo {r.weightPercentile ?? '—'}.p · boy {r.lengthPercentile ?? '—'}.p
            </Text>
          </View>
          <Pressable onPress={() => setRecords((prev) => prev.filter((x) => x.id !== r.id))} hitSlop={8}>
            <Ionicons name="trash-outline" size={18} color="#B94A48" />
          </Pressable>
        </View>
      ))}

      <DatePickerModal
        visible={showBirthPicker}
        onClose={() => setShowBirthPicker(false)}
        onSelect={async (d) => {
          const next = { ...profile, birthDate: localDateKey(d) };
          setProfile(next);
          await saveBabyProfile(next, user?.id);
          setShowBirthPicker(false);
        }}
        selectedDate={profile.birthDate ? new Date(profile.birthDate + 'T00:00:00') : new Date()}
        maxDate={new Date()}
        accentColor={colors.floTeal}
      />
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, borderRadius: 20, borderWidth: 1, marginBottom: 14 },
  cardTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 17, marginBottom: 10 },
  rowBtn: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1 },
  rowLbl: { fontFamily: Fonts.sansMedium, fontSize: 13.5 },
  rowVal: { fontFamily: Fonts.sansBold, fontSize: 13.5 },
  sexRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  sexChip: { flex: 1, paddingVertical: 10, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  sexText: { fontFamily: Fonts.sansBold, fontSize: 13.5 },
  summaryCard: { padding: 18, borderRadius: 22, borderWidth: 1, marginBottom: 14 },
  sumLabel: { fontFamily: Fonts.sansBold, fontSize: 11.5, letterSpacing: 0.5 },
  sumWeight: { fontFamily: Fonts.serifSemiBold, fontSize: 32, marginTop: 2 },
  note: { fontFamily: Fonts.sansRegular, fontSize: 13, lineHeight: 19, marginVertical: 8 },
  statsRow: { flexDirection: 'row', gap: 8 },
  statBox: { flex: 1, padding: 11, borderRadius: 13, alignItems: 'center' },
  statVal: { fontFamily: Fonts.serifSemiBold, fontSize: 18, marginBottom: 2 },
  statLbl: { fontFamily: Fonts.sansRegular, fontSize: 11 },
  inputsRow: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  inpLabel: { fontFamily: Fonts.sansSemiBold, fontSize: 12, marginBottom: 5 },
  inp: {
    height: 44,
    borderRadius: 13,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontFamily: Fonts.sansSemiBold,
    fontSize: 14.5,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 8,
    gap: 8,
  },
  rowWeight: { fontFamily: Fonts.sansBold, fontSize: 14 },
  rowHead: { fontFamily: Fonts.sansRegular, fontSize: 12, marginTop: 2 },
});
