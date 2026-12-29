import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { useAuth } from '@/src/contexts/AuthContext';
import { isMaleUser } from '@/src/utils/gender';
import { getWellnessData, setWellnessData } from '@/src/utils/wellnessStorage';
import { EditorialEmptyState, EditorialScreen } from '@/src/components/ScreenShell';
import { RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

const FEATURE_KEY = 'bbt_records';

interface BBTRecord {
  day?: number;
  temp: number;
  date: string;
}

export default function BBTChartScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const male = isMaleUser(user);

  const [records, setRecords] = useState<BBTRecord[]>([]);
  const [newDay, setNewDay] = useState('');
  const [newTemp, setNewTemp] = useState('');

  useEffect(() => {
    if (male) router.replace('/tabs/home');
  }, [male, router]);

  useEffect(() => {
    let active = true;
    getWellnessData<BBTRecord[]>(FEATURE_KEY, user?.id).then((saved) => {
      if (active && Array.isArray(saved)) setRecords(saved);
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

  const normalizedRecords = records.map((r, idx) => ({
    day: typeof r.day === 'number' && !Number.isNaN(r.day) ? r.day : idx + 1,
    temp: Number(r.temp),
    date: r.date,
  })).sort((a, b) => a.day - b.day);

  const handleAddTemp = () => {
    const d = parseInt(newDay, 10);
    const t = parseFloat(newTemp.replace(',', '.'));
    if (Number.isNaN(d) || d < 1 || d > 60 || Number.isNaN(t) || t < 35 || t > 40) {
      Alert.alert('Geçersiz değer', 'Döngü günü (1-60) ve sıcaklık değeri (35.0 - 40.0 °C) girin.');
      return;
    }

    const entry: BBTRecord = {
      day: d,
      temp: t,
      date: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }),
    };

    const updated = [...normalizedRecords.filter((r) => r.day !== d), entry].sort((a, b) => (a.day ?? 0) - (b.day ?? 0));
    setRecords(updated);
    void setWellnessData(FEATURE_KEY, updated, user?.id);
    setNewDay('');
    setNewTemp('');
    triggerHaptic('success');
    Alert.alert('Kaydedildi', `${d}. gün sıcaklığı ${t.toFixed(1)} °C olarak eklendi.`);
  };

  // Detect actual thermal shift >= 0.3 °C
  let ovDay: number | null = null;
  let ovDelta = 0;
  for (let i = 1; i < normalizedRecords.length; i++) {
    const diff = normalizedRecords[i].temp - normalizedRecords[i - 1].temp;
    if (diff >= 0.3) {
      ovDay = normalizedRecords[i].day;
      ovDelta = diff;
      break;
    }
  }

  if (male) return null;

  return (
    <EditorialScreen
      kicker="Isı takibi"
      title="Bazal vücut sıcaklığı"
      subtitle="Sabah uyanır uyanmaz ölçülen ısı eğrisiyle ovülasyon takibi"
    >
      <RevealView delay={25}>
        <View style={[styles.banner, { backgroundColor: colors.floTealLight, borderColor: colors.floTeal + '40' }]}>
          <Ionicons
            name={ovDay ? 'checkmark-circle-outline' : 'thermometer-outline'}
            size={22}
            color={colors.floTeal}
          />
          <View style={{ flex: 1 }}>
            <Text style={[styles.bannerTitle, { color: colors.floTeal }]}>
              {ovDay ? `${ovDay}. günde belirgin ısı artışı` : 'Ölçümleriniz takip ediliyor'}
            </Text>
            <Text style={[styles.bannerDesc, { color: colors.textSecondary }]}>
              {ovDay
                ? `Sıcaklık bir önceki kayda göre ${ovDelta.toFixed(1)} °C yükseldi; luteal evreye geçiş işareti olabilir.`
                : 'Yumurtlama sonrasında progesteron artışı sabah sıcaklığını genellikle 0.3–0.5 °C yükseltir.'}
            </Text>
          </View>
        </View>
      </RevealView>

      <RevealView delay={50}>
        <View style={[styles.chartCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.chartTitle, { color: colors.text }]}>Sıcaklık eğrisi (°C)</Text>
          {normalizedRecords.length === 0 ? (
            <EditorialEmptyState
              icon="thermometer-outline"
              title="Henüz ölçüm yok"
              message="Aşağıdaki alandan bugünkü sıcaklığı girerek grafiği oluşturmaya başlayabilirsiniz."
            />
          ) : (
            <>
              <View style={styles.barsContainer}>
                {normalizedRecords.slice(-14).map((item) => {
                  const heightPercent = Math.min(100, Math.max(12, ((item.temp - 35.8) / 1.5) * 100));
                  const isHigh = item.temp >= 36.6;
                  const isOv = item.day === ovDay;
                  return (
                    <View key={item.day} style={styles.barCol}>
                      <Text style={[styles.barTempText, { color: isHigh ? colors.primary : colors.textMuted }]}>
                        {item.temp.toFixed(1)}
                      </Text>
                      <View style={[styles.barSlot, { backgroundColor: colors.inputBg }]}>
                        <View
                          style={[
                            styles.barFill,
                            {
                              height: `${heightPercent}%` as any,
                              backgroundColor: isOv ? colors.primaryDark : isHigh ? colors.primary : colors.floTeal,
                            },
                          ]}
                        />
                      </View>
                      <Text style={[styles.barDayText, { color: colors.textSecondary }]}>G{item.day}</Text>
                    </View>
                  );
                })}
              </View>
              <View style={[styles.chartLegend, { borderTopColor: colors.border }]}>
                <View style={styles.legItem}>
                  <View style={[styles.legDot, { backgroundColor: colors.floTeal }]} />
                  <Text style={[styles.legText, { color: colors.textMuted }]}>Foliküler</Text>
                </View>
                <View style={styles.legItem}>
                  <View style={[styles.legDot, { backgroundColor: colors.primary }]} />
                  <Text style={[styles.legText, { color: colors.textMuted }]}>Luteal</Text>
                </View>
                <View style={styles.legItem}>
                  <View style={[styles.legDot, { backgroundColor: colors.primaryDark }]} />
                  <Text style={[styles.legText, { color: colors.textMuted }]}>Sıçrama</Text>
                </View>
              </View>
            </>
          )}
        </View>
      </RevealView>

      <RevealView delay={80}>
        <View style={[styles.addCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.addCardTitle, { color: colors.text }]}>Yeni ölçüm ekle</Text>
          <View style={styles.addRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.addLabel, { color: colors.textMuted }]}>Döngü günü</Text>
              <TextInput
                style={[styles.addInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.inputBg }]}
                keyboardType="numeric"
                placeholder="Örn. 14"
                placeholderTextColor={colors.textMuted}
                value={newDay}
                onChangeText={setNewDay}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.addLabel, { color: colors.textMuted }]}>Sıcaklık (°C)</Text>
              <TextInput
                style={[styles.addInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.inputBg }]}
                keyboardType="decimal-pad"
                placeholder="Örn. 36.7"
                placeholderTextColor={colors.textMuted}
                value={newTemp}
                onChangeText={setNewTemp}
              />
            </View>
          </View>
          <SpringButton
            title="Sıcaklığı kaydet"
            icon="checkmark-circle-outline"
            onPress={handleAddTemp}
          />
        </View>
      </RevealView>
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    gap: 11,
    padding: 15,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 14,
  },
  bannerTitle: { fontFamily: Fonts.sansBold, fontSize: 13.5, marginBottom: 2 },
  bannerDesc: { fontFamily: Fonts.sansRegular, fontSize: 12.5, lineHeight: 18 },
  chartCard: { padding: 16, borderRadius: 22, borderWidth: 1, marginBottom: 14 },
  chartTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 17, marginBottom: 14 },
  barsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 158,
    paddingBottom: 6,
  },
  barCol: { alignItems: 'center', flex: 1 },
  barTempText: { fontFamily: Fonts.sansBold, fontSize: 9, marginBottom: 4 },
  barSlot: { width: 13, height: 110, justifyContent: 'flex-end', borderRadius: 7, overflow: 'hidden' },
  barFill: { width: '100%', borderRadius: 7 },
  barDayText: { fontFamily: Fonts.sansSemiBold, fontSize: 10, marginTop: 6 },
  chartLegend: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    paddingTop: 12,
    marginTop: 8,
  },
  legItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legDot: { width: 8, height: 8, borderRadius: 4 },
  legText: { fontFamily: Fonts.sansMedium, fontSize: 11 },
  addCard: { padding: 16, borderRadius: 22, borderWidth: 1 },
  addCardTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 17, marginBottom: 12 },
  addRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  addLabel: { fontFamily: Fonts.sansSemiBold, fontSize: 12, marginBottom: 6 },
  addInput: {
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 13,
    fontFamily: Fonts.sansSemiBold,
    fontSize: 15,
  },
});
