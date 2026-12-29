import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { useAuth } from '@/src/contexts/AuthContext';
import { isMaleUser } from '@/src/utils/gender';
import { getWellnessData, setWellnessData } from '@/src/utils/wellnessStorage';
import { MedicalDisclaimer } from '@/src/components/MedicalDisclaimer';
import { EditorialEmptyState, EditorialScreen } from '@/src/components/ScreenShell';
import { RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

interface WeightEntry {
  id: string;
  week: number;
  weight: number;
  date: string;
}

export default function WeightTrackerScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const male = isMaleUser(user);

  const [prePregnancyWeight, setPrePregnancyWeight] = useState<number>(0);
  const [currentInput, setCurrentInput] = useState<string>('');
  const [currentWeekInput, setCurrentWeekInput] = useState<string>('');
  const [entries, setEntries] = useState<WeightEntry[]>([]);

  useEffect(() => {
    if (male) router.replace('/tabs/home');
  }, [male, router]);

  useEffect(() => {
    let active = true;
    getWellnessData<WeightEntry[]>('weight_entries', user?.id).then((saved) => {
      if (active && Array.isArray(saved)) setEntries(saved);
    });
    getWellnessData<number>('pre_pregnancy_weight', user?.id).then((w) => {
      if (active && typeof w === 'number') setPrePregnancyWeight(w);
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

  const saveEntries = (updated: WeightEntry[]) => {
    setEntries(updated);
    void setWellnessData('weight_entries', updated, user?.id);
  };

  const handleAddWeight = () => {
    const w = parseFloat(currentInput.replace(',', '.'));
    const wk = parseInt(currentWeekInput, 10);
    if (Number.isNaN(w) || Number.isNaN(wk) || w <= 0 || wk <= 0) {
      Alert.alert('Geçersiz değer', 'Geçerli hafta ve kilo değeri girin.');
      return;
    }

    if (prePregnancyWeight <= 0) {
      setPrePregnancyWeight(w);
      void setWellnessData('pre_pregnancy_weight', w, user?.id);
    }

    const newEntry: WeightEntry = {
      id: Date.now().toString(),
      week: wk,
      weight: w,
      date: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }),
    };

    const updated = [newEntry, ...entries.filter((e) => e.week !== wk)].sort((a, b) => b.week - a.week);
    saveEntries(updated);
    setCurrentInput('');
    triggerHaptic('success');
    Alert.alert('Kaydedildi', `${wk}. hafta kilonuz ${w} kg olarak eklendi.`);
  };

  const hasData = entries.length > 0 || prePregnancyWeight > 0;
  const latestWeight = entries.length > 0 ? entries[0].weight : prePregnancyWeight > 0 ? prePregnancyWeight : null;
  const totalGain =
    prePregnancyWeight > 0 && latestWeight != null
      ? parseFloat((latestWeight - prePregnancyWeight).toFixed(1))
      : null;

  const handleDeleteEntry = (id: string, week: number) => {
    Alert.alert('Kaydı sil', `${week}. hafta kilo kaydı silinsin mi?`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: () => saveEntries(entries.filter((e) => e.id !== id)),
      },
    ]);
  };

  if (male) return null;

  return (
    <EditorialScreen
      kicker="Haftalık seyir"
      title="Kilo takibi"
      subtitle="Gebelik sürecindeki sağlıklı değişimi kaydedin"
    >
      <RevealView delay={25}>
        <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.summaryTopRow}>
            <View>
              <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>Toplam değişim</Text>
              <Text style={[styles.summaryBig, { color: colors.primary }]}>
                {totalGain != null ? `${totalGain >= 0 ? '+' : ''}${totalGain} kg` : '—'}
              </Text>
            </View>
            <View style={[styles.refPill, { backgroundColor: hasData ? colors.floTealLight : colors.inputBg }]}>
              <Text style={[styles.refPillText, { color: hasData ? colors.floTeal : colors.textMuted }]}>
                {hasData ? 'Genel aralık: 11–16 kg' : 'Veri bekleniyor'}
              </Text>
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={[styles.wStatBox, { backgroundColor: colors.inputBg }]}>
              <Text style={[styles.wStatNum, { color: colors.text }]}>
                {prePregnancyWeight > 0 ? `${prePregnancyWeight} kg` : '—'}
              </Text>
              <Text style={[styles.wStatLabel, { color: colors.textMuted }]}>Başlangıç</Text>
            </View>
            <View style={[styles.wStatBox, { backgroundColor: colors.inputBg }]}>
              <Text style={[styles.wStatNum, { color: colors.text }]}>
                {latestWeight != null ? `${latestWeight} kg` : '—'}
              </Text>
              <Text style={[styles.wStatLabel, { color: colors.textMuted }]}>Güncel</Text>
            </View>
          </View>
        </View>
      </RevealView>

      <RevealView delay={55}>
        <View style={[styles.inputCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.inputCardTitle, { color: colors.text }]}>Yeni kayıt ekle</Text>
          <View style={styles.inputRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Hafta</Text>
              <TextInput
                style={[styles.textInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.inputBg }]}
                keyboardType="numeric"
                placeholder="Örn. 16"
                placeholderTextColor={colors.textMuted}
                value={currentWeekInput}
                onChangeText={setCurrentWeekInput}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Kilo (kg)</Text>
              <TextInput
                style={[styles.textInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.inputBg }]}
                keyboardType="decimal-pad"
                placeholder="Örn. 64.5"
                placeholderTextColor={colors.textMuted}
                value={currentInput}
                onChangeText={setCurrentInput}
              />
            </View>
          </View>
          <SpringButton
            title="Kaydet"
            icon="add-circle-outline"
            onPress={handleAddWeight}
          />
        </View>
      </RevealView>

      <Text style={[styles.histTitle, { color: colors.text }]}>Kayıt geçmişi</Text>
      {entries.length === 0 ? (
        <EditorialEmptyState
          icon="scale-outline"
          title="Henüz kilo kaydı yok"
          message="Hafta ve kilo değerinizi girerek düzenli takip oluşturabilirsiniz."
        />
      ) : (
        <View style={{ gap: 8 }}>
          {entries.map((item) => (
            <View
              key={item.id}
              style={[styles.entryRow, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11 }}>
                <View style={[styles.weekCircle, { backgroundColor: colors.accentLight }]}>
                  <Text style={[styles.weekCircleText, { color: colors.primary }]}>{item.week}</Text>
                </View>
                <View>
                  <Text style={[styles.entryWeekTitle, { color: colors.text }]}>{item.week}. hafta</Text>
                  <Text style={[styles.entryDate, { color: colors.textMuted }]}>{item.date}</Text>
                </View>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Text style={[styles.entryWeight, { color: colors.text }]}>{item.weight} kg</Text>
                <Pressable onPress={() => handleDeleteEntry(item.id, item.week)} hitSlop={8}>
                  <Ionicons name="trash-outline" size={17} color={colors.textMuted} />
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
  summaryCard: { padding: 18, borderRadius: 22, borderWidth: 1, marginBottom: 14 },
  summaryTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 },
  summaryLabel: { fontFamily: Fonts.sansSemiBold, fontSize: 12 },
  summaryBig: { fontFamily: Fonts.serifSemiBold, fontSize: 34, marginTop: 2 },
  refPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  refPillText: { fontFamily: Fonts.sansBold, fontSize: 11 },
  statsRow: { flexDirection: 'row', gap: 10 },
  wStatBox: { flex: 1, padding: 12, borderRadius: 14, alignItems: 'center' },
  wStatNum: { fontFamily: Fonts.serifSemiBold, fontSize: 18, marginBottom: 2 },
  wStatLabel: { fontFamily: Fonts.sansRegular, fontSize: 11.5 },
  inputCard: { padding: 16, borderRadius: 22, borderWidth: 1, marginBottom: 16 },
  inputCardTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 17, marginBottom: 12 },
  inputRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  fieldLabel: { fontFamily: Fonts.sansSemiBold, fontSize: 12, marginBottom: 6 },
  textInput: {
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 13,
    fontFamily: Fonts.sansSemiBold,
    fontSize: 15,
  },
  histTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 19, marginBottom: 10 },
  entryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 13,
    borderRadius: 17,
    borderWidth: 1,
  },
  weekCircle: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  weekCircleText: { fontFamily: Fonts.serifSemiBold, fontSize: 15 },
  entryWeekTitle: { fontFamily: Fonts.sansBold, fontSize: 14 },
  entryDate: { fontFamily: Fonts.sansRegular, fontSize: 11.5, marginTop: 1 },
  entryWeight: { fontFamily: Fonts.serifSemiBold, fontSize: 18 },
});
