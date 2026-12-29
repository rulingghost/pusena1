import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import { customFetch } from '@/src/api/customFetch';
import { calculatePregnancyProgress, DAY_MS, toCalendarUtc } from '@/src/utils/dateOnly';
import { EditorialScreen, IllustratedBanner } from '@/src/components/ScreenShell';
import { RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

export default function DueDateCalculatorScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [method, setMethod] = useState<'lmp' | 'conception' | 'ivf'>('lmp');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [calculated, setCalculated] = useState<{
    dueDate: Date;
    currentWeek: number;
    currentDay: number;
    daysRemaining: number;
    zodiac: string;
  } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const calculateDueDate = () => {
    triggerHaptic('light');
    const baseDate = toCalendarUtc(selectedDate);
    let due: Date;
    let lmpDate: Date;

    if (method === 'lmp') {
      lmpDate = baseDate;
      due = new Date(baseDate.getTime() + 280 * DAY_MS);
    } else if (method === 'conception') {
      lmpDate = new Date(baseDate.getTime() - 14 * DAY_MS);
      due = new Date(baseDate.getTime() + 266 * DAY_MS);
    } else {
      lmpDate = new Date(baseDate.getTime() - 19 * DAY_MS);
      due = new Date(baseDate.getTime() + 261 * DAY_MS);
    }

    const prog = calculatePregnancyProgress(lmpDate, due);
    const m = due.getMonth() + 1;
    const d = due.getDate();
    let zodiac = 'Koç';
    if ((m === 3 && d >= 21) || (m === 4 && d <= 19)) zodiac = 'Koç';
    else if ((m === 4 && d >= 20) || (m === 5 && d <= 20)) zodiac = 'Boğa';
    else if ((m === 5 && d >= 21) || (m === 6 && d <= 20)) zodiac = 'İkizler';
    else if ((m === 6 && d >= 21) || (m === 7 && d <= 22)) zodiac = 'Yengeç';
    else if ((m === 7 && d >= 23) || (m === 8 && d <= 22)) zodiac = 'Aslan';
    else if ((m === 8 && d >= 23) || (m === 9 && d <= 22)) zodiac = 'Başak';
    else if ((m === 9 && d >= 23) || (m === 10 && d <= 22)) zodiac = 'Terazi';
    else if ((m === 10 && d >= 23) || (m === 11 && d <= 21)) zodiac = 'Akrep';
    else if ((m === 11 && d >= 22) || (m === 12 && d <= 21)) zodiac = 'Yay';
    else if ((m === 12 && d >= 22) || (m === 1 && d <= 19)) zodiac = 'Oğlak';
    else if ((m === 1 && d >= 20) || (m === 2 && d <= 18)) zodiac = 'Kova';
    else zodiac = 'Balık';

    setCalculated({
      dueDate: due,
      currentWeek: prog.week,
      currentDay: prog.day,
      daysRemaining: prog.daysRemaining,
      zodiac,
    });
  };

  const handleSaveToProfile = async () => {
    if (!calculated) return;
    setIsSaving(true);
    try {
      let lmpDate: Date;
      if (method === 'lmp') lmpDate = selectedDate;
      else if (method === 'conception') lmpDate = new Date(selectedDate.getTime() - 14 * DAY_MS);
      else lmpDate = new Date(selectedDate.getTime() - 19 * DAY_MS);

      await customFetch('/api/pregnancy', {
        method: 'POST',
        body: JSON.stringify({ lastMenstrualPeriod: lmpDate.toISOString() }),
      });

      await queryClient.invalidateQueries({ queryKey: ['/api/pregnancy'] });
      await queryClient.invalidateQueries({ queryKey: ['/api/dashboard'] });
      triggerHaptic('success');
      Alert.alert('Kaydedildi', 'Doğum tarihi ve gebelik profiliniz güncellendi.');
      router.push('/pregnancy');
    } catch {
      Alert.alert('Hata', 'Kayıt yapılamadı.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <EditorialScreen
      kicker="Naegele ve IVF hesabı"
      title="Tahmini doğum tarihi"
      subtitle="Farklı başlangıç tarihlerine göre hesaplayın"
    >
      <IllustratedBanner
        image={AppImages.artPregnancyWeeks}
        height={152}
        kicker="Geri sayım"
        title="Buluşma gününüze birlikte bakalım"
        subtitle="SAT, gebe kalma veya 5. gün embriyo transferine göre hesap"
      />

      <RevealView delay={30}>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Hesaplama yöntemi</Text>
          <View style={{ gap: 8 }}>
            {[
              { key: 'lmp' as const, label: 'Son adet tarihi (SAT)' },
              { key: 'conception' as const, label: 'Gebe kalma tarihi' },
              { key: 'ivf' as const, label: 'Tüp bebek (5. gün embriyo)' },
            ].map((m) => {
              const active = method === m.key;
              return (
                <Pressable
                  key={m.key}
                  style={[
                    styles.methodBtn,
                    {
                      backgroundColor: active ? colors.primary : colors.inputBg,
                      borderColor: active ? colors.primaryDark : colors.border,
                    },
                  ]}
                  onPress={() => {
                    triggerHaptic('selection');
                    setMethod(m.key);
                    setCalculated(null);
                  }}
                >
                  <Text style={[styles.methodBtnText, { color: active ? '#FFFFFF' : colors.text }]}>
                    {m.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </RevealView>

      <RevealView delay={60}>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.dateBoxLabel, { color: colors.textMuted }]}>
            {method === 'lmp'
              ? 'Son adetinizin ilk günü'
              : method === 'conception'
                ? 'Gebe kalma günü'
                : 'Embriyo transfer günü'}
          </Text>
          <Text style={[styles.selectedDateText, { color: colors.text }]}>
            {selectedDate.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
          </Text>

          <View style={styles.stepperRow}>
            {[
              { label: '-1 hafta', days: -7 },
              { label: '-1 gün', days: -1 },
              { label: '+1 gün', days: 1 },
              { label: '+1 hafta', days: 7 },
            ].map((s) => (
              <Pressable
                key={s.label}
                style={[styles.stepperBtn, { backgroundColor: colors.inputBg }]}
                onPress={() => {
                  triggerHaptic('selection');
                  setSelectedDate(new Date(selectedDate.getTime() + s.days * DAY_MS));
                }}
              >
                <Text style={[styles.stepperBtnText, { color: colors.text }]}>{s.label}</Text>
              </Pressable>
            ))}
          </View>

          <SpringButton
            title="Hesapla"
            icon="calculator-outline"
            onPress={calculateDueDate}
          />
        </View>
      </RevealView>

      {calculated && (
        <RevealView delay={25}>
          <View style={[styles.resultCard, { backgroundColor: colors.cardElevated, borderColor: colors.primary + '55' }]}>
            <Text style={[styles.resKicker, { color: colors.primary }]}>Tahmini doğum tarihi</Text>
            <Text style={[styles.resDueDate, { color: colors.text }]}>
              {calculated.dueDate.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
            </Text>

            <View style={styles.resGrid}>
              <View style={[styles.resItem, { backgroundColor: colors.inputBg }]}>
                <Text style={[styles.resVal, { color: colors.primary }]}>{calculated.currentWeek}. hafta</Text>
                <Text style={[styles.resLbl, { color: colors.textMuted }]}>Mevcut hafta</Text>
              </View>
              <View style={[styles.resItem, { backgroundColor: colors.inputBg }]}>
                <Text style={[styles.resVal, { color: colors.floTeal }]}>{calculated.daysRemaining} gün</Text>
                <Text style={[styles.resLbl, { color: colors.textMuted }]}>Kalan süre</Text>
              </View>
              <View style={[styles.resItem, { backgroundColor: colors.inputBg }]}>
                <Text style={[styles.resVal, { color: colors.text }]}>{calculated.zodiac}</Text>
                <Text style={[styles.resLbl, { color: colors.textMuted }]}>Burç</Text>
              </View>
            </View>

            <SpringButton
              title="Gebelik takibini başlat"
              icon="checkmark-circle-outline"
              onPress={handleSaveToProfile}
              loading={isSaving}
              disabled={isSaving}
            />
          </View>
        </RevealView>
      )}
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, borderRadius: 22, borderWidth: 1, marginBottom: 14 },
  sectionTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 17, marginBottom: 10 },
  methodBtn: { paddingVertical: 12, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1 },
  methodBtnText: { fontFamily: Fonts.sansSemiBold, fontSize: 13.5 },
  dateBoxLabel: { fontFamily: Fonts.sansMedium, fontSize: 12.5 },
  selectedDateText: { fontFamily: Fonts.serifSemiBold, fontSize: 22, marginVertical: 8 },
  stepperRow: { flexDirection: 'row', gap: 7, marginTop: 4, marginBottom: 14 },
  stepperBtn: { flex: 1, paddingVertical: 9, borderRadius: 11, alignItems: 'center' },
  stepperBtnText: { fontFamily: Fonts.sansSemiBold, fontSize: 12 },
  resultCard: { padding: 20, borderRadius: 24, borderWidth: 1.4, alignItems: 'center' },
  resKicker: { fontFamily: Fonts.sansBold, fontSize: 11.5, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 4 },
  resDueDate: { fontFamily: Fonts.serifSemiBold, fontSize: 26, textAlign: 'center', marginBottom: 16 },
  resGrid: { flexDirection: 'row', gap: 8, width: '100%', marginBottom: 16 },
  resItem: { flex: 1, padding: 12, borderRadius: 14, alignItems: 'center' },
  resVal: { fontFamily: Fonts.serifSemiBold, fontSize: 16, marginBottom: 2 },
  resLbl: { fontFamily: Fonts.sansRegular, fontSize: 11, textAlign: 'center' },
});
