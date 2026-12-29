import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import { usePregnancyControllerGetWeekContent } from '@/src/api/generated/api';
import { LoadingScreen } from '@/src/components/LoadingScreen';
import { MedicalDisclaimer } from '@/src/components/MedicalDisclaimer';
import {
  EditorialEmptyState,
  EditorialScreen,
  IllustratedBanner,
} from '@/src/components/ScreenShell';
import { RevealView } from '@/src/components/MotionKit';

export default function WeekDetailScreen() {
  const { colors } = useTheme();
  const { weekNumber = '' } = useLocalSearchParams();
  const wn = Number(weekNumber) || 1;
  const { data, isLoading } = usePregnancyControllerGetWeekContent(wn);

  if (isLoading) return <LoadingScreen />;

  return (
    <EditorialScreen
      kicker={`${wn <= 13 ? 1 : wn <= 27 ? 2 : 3}. trimester`}
      title={`${wn}. hafta`}
      subtitle={data?.title ?? 'Haftalık gelişim özeti'}
    >
      {data ? (
        <View style={{ gap: 12 }}>
          <IllustratedBanner
            image={AppImages.onboardPregnancy}
            kicker={`${wn}. hafta gelişimi`}
            title={data.title ?? `${wn}. hafta`}
            subtitle={data.babySize ? `Tahmini boyut: ${data.babySize}` : undefined}
            height={152}
          />

          <RevealView delay={30}>
            <View style={styles.sizeRow}>
              <View style={[styles.sizeBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Ionicons name="leaf-outline" size={18} color={colors.primary} />
                <Text style={[styles.sizeLabel, { color: colors.textMuted }]}>Boyut</Text>
                <Text style={[styles.sizeValue, { color: colors.text }]}>{data.babySize ?? '—'}</Text>
              </View>
              <View style={[styles.sizeBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Ionicons name="scale-outline" size={18} color={colors.floTeal} />
                <Text style={[styles.sizeLabel, { color: colors.textMuted }]}>Ağırlık</Text>
                <Text style={[styles.sizeValue, { color: colors.text }]}>{data.babyWeight ?? '—'}</Text>
              </View>
            </View>
          </RevealView>

          <RevealView delay={50}>
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Section title="Bebek gelişimi" text={data.babyDevelopment} colors={colors} />
              <Section title="Organ gelişimi" text={data.organDevelopment} colors={colors} />
              <Section title="Annede değişimler" text={data.motherChanges} colors={colors} />

              {(data.commonSymptoms?.length ?? 0) > 0 && (
                <>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>Yaygın belirtiler</Text>
                  <View style={styles.chipRow}>
                    {(data.commonSymptoms ?? []).map((s, i) => (
                      <View key={i} style={[styles.symptomChip, { backgroundColor: colors.accentLight }]}>
                        <Text style={[styles.symptomChipText, { color: colors.primary }]}>{s}</Text>
                      </View>
                    ))}
                  </View>
                </>
              )}

              {(data.tips?.length ?? 0) > 0 && (
                <>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>Öneriler</Text>
                  {(data.tips ?? []).map((t, i) => (
                    <View key={i} style={styles.tipRow}>
                      <Ionicons name="checkmark-circle-outline" size={16} color={colors.floTeal} style={{ marginTop: 2 }} />
                      <Text style={[styles.tipText, { color: colors.textSecondary }]}>{t}</Text>
                    </View>
                  ))}
                </>
              )}

              {(data.warnings?.length ?? 0) > 0 && (
                <View style={styles.warningBox}>
                  <Ionicons name="alert-circle-outline" size={18} color="#B94A48" />
                  <View style={{ flex: 1 }}>
                    {(data.warnings ?? []).map((w, i) => (
                      <Text key={i} style={styles.warningText}>{w}</Text>
                    ))}
                  </View>
                </View>
              )}
            </View>
          </RevealView>
        </View>
      ) : (
        <EditorialEmptyState
          icon="calendar-outline"
          title="İçerik bulunamadı"
          message="Bu hafta için henüz içerik eklenmemiş."
        />
      )}

      <MedicalDisclaimer variant="pregnancy" style={{ marginTop: 14 }} />
    </EditorialScreen>
  );
}

function Section({ title, text, colors }: { title: string; text?: string; colors: any }) {
  if (!text) return null;
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={[styles.sectionTitle, { color: colors.text, marginTop: 0 }]}>{title}</Text>
      <Text style={[styles.sectionText, { color: colors.textSecondary }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sizeRow: { flexDirection: 'row', gap: 10 },
  sizeBox: {
    flex: 1,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    gap: 4,
  },
  sizeLabel: { fontFamily: Fonts.sansMedium, fontSize: 11.5 },
  sizeValue: { fontFamily: Fonts.serifSemiBold, fontSize: 17, textAlign: 'center' },
  card: { borderRadius: 22, borderWidth: 1, padding: 18 },
  sectionTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 17, marginTop: 14, marginBottom: 6 },
  sectionText: { fontFamily: Fonts.sansRegular, fontSize: 13.5, lineHeight: 20 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  symptomChip: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 12 },
  symptomChipText: { fontFamily: Fonts.sansSemiBold, fontSize: 12.5 },
  tipRow: { flexDirection: 'row', gap: 8, marginBottom: 6, alignItems: 'flex-start' },
  tipText: { flex: 1, fontFamily: Fonts.sansRegular, fontSize: 13.5, lineHeight: 19 },
  warningBox: {
    flexDirection: 'row',
    gap: 8,
    padding: 13,
    borderRadius: 14,
    marginTop: 14,
    backgroundColor: 'rgba(185,74,72,0.09)',
  },
  warningText: { fontFamily: Fonts.sansMedium, color: '#B94A48', fontSize: 12.5, lineHeight: 18 },
});
