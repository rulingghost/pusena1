import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import { usePeriodControllerGet, usePregnancyControllerGet } from '@/src/api/generated/api';
import { useAuth } from '@/src/contexts/AuthContext';
import { FITNESS_PHASES, resolvePhase, type FitnessPhaseId } from '@/src/data/cycleFitness';
import { ageInDays, loadBabyProfile } from '@/src/data/babyProfile';
import { EditorialScreen, EditorialSectionHeader, IllustratedBanner } from '@/src/components/ScreenShell';
import { RevealView, triggerHaptic } from '@/src/components/MotionKit';
import { MedicalDisclaimer } from '@/src/components/MedicalDisclaimer';

export default function CycleFitnessScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const isMale = user?.gender === 'MALE';

  const { data: period } = usePeriodControllerGet({ query: { retry: false, enabled: !isMale } });
  const { data: preg } = usePregnancyControllerGet({ query: { retry: false, enabled: !isMale } });
  const [birthDays, setBirthDays] = useState<number | null>(null);
  const [override, setOverride] = useState<FitnessPhaseId | null>(null);

  useEffect(() => {
    void loadBabyProfile(user?.id).then((p) => setBirthDays(ageInDays(p.birthDate)));
  }, [user?.id]);

  const cycleDay = period?.currentCycle?.currentCycleDay ?? null;
  const periodLength = period?.currentCycle?.periodLength ?? 5;
  const cycleLength = period?.currentCycle?.cycleLength ?? period?.averageCycleLength ?? 28;
  const isPregnant = !!preg?.isActive;
  const isPostpartum = birthDays != null && birthDays >= 0 && birthDays <= 42;

  const autoId = resolvePhase({ isPregnant, isPostpartum, cycleDay, periodLength, cycleLength });
  const selectedId = override ?? autoId;
  const currentPhase = FITNESS_PHASES.find((p) => p.id === selectedId) ?? FITNESS_PHASES[1];

  const autoLabel = useMemo(() => {
    if (isMale) return 'Partnerinizin dönemine uygun hareket rehberi';
    if (isPostpartum) return `Lohusalık ${birthDays}. gün · hekim onayı olmadan egzersiz yok`;
    if (isPregnant) return `Gebelik ${preg?.currentWeek}. hafta · konuşma temposu`;
    if (cycleDay == null) return 'Döngü kaydı yok; foliküler içerik örnek olarak gösterilir';
    return `Bugün döngünün ${cycleDay}. günü (${cycleLength} günlük ortalama)`;
  }, [isMale, isPostpartum, isPregnant, birthDays, preg, cycleDay, cycleLength]);

  return (
    <EditorialScreen kicker="Beden ritmi" title="Döngüye göre hareket" subtitle={autoLabel}>
      <RevealView delay={20}>
        <IllustratedBanner
          image={AppImages.artYogaFlow}
          kicker={currentPhase.intensity}
          title={currentPhase.title}
          subtitle={currentPhase.dayHint}
          height={168}
          style={styles.banner}
        />
      </RevealView>

      <RevealView delay={60}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.phaseChips}
        >
          {FITNESS_PHASES.map((p) => {
            const isSel = selectedId === p.id;
            const isAuto = !isMale && autoId === p.id;
            return (
              <Pressable
                key={p.id}
                style={[
                  styles.phaseChip,
                  {
                    backgroundColor: isSel ? colors.primary : colors.card,
                    borderColor: isSel ? colors.primary : colors.border,
                  },
                ]}
                onPress={() => {
                  triggerHaptic('light');
                  setOverride(p.id);
                }}
              >
                <Text style={[styles.phaseChipText, { color: isSel ? '#FFFFFF' : colors.text }]}>
                  {p.title.split(' ')[0]}
                  {isAuto ? ' · bugün' : ''}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </RevealView>

      <RevealView delay={100}>
        <View style={[styles.heroCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
          <Text style={[styles.energy, { color: colors.text }]}>{currentPhase.energy}</Text>
          <View style={[styles.whyBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
            <Text style={[styles.whyTitle, { color: colors.text }]}>Neden bu tempo?</Text>
            <Text style={[styles.whyDesc, { color: colors.textSecondary }]}>{currentPhase.hormone}</Text>
          </View>

          <EditorialSectionHeader title="Önerilen hareketler" />
          {currentPhase.workouts.map((w, i) => (
            <View
              key={i}
              style={[styles.workoutRow, { backgroundColor: colors.background, borderColor: colors.border }]}
            >
              <View style={[styles.workoutIcon, { backgroundColor: colors.primary + '1A' }]}>
                <Ionicons name="barbell-outline" size={18} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.workoutName, { color: colors.text }]}>
                  {w.name} · {w.minutes}
                </Text>
                <Text style={[styles.how, { color: colors.textSecondary }]}>{w.how}</Text>
              </View>
            </View>
          ))}

          <EditorialSectionHeader title="Bu evrede kaçının" />
          {currentPhase.avoid.map((a, i) => (
            <View key={i} style={styles.avoidRow}>
              <Ionicons name="remove-circle-outline" size={16} color={colors.warning} />
              <Text style={[styles.avoidText, { color: colors.textSecondary }]}>{a}</Text>
            </View>
          ))}

          <View style={[styles.nutritionBox, { backgroundColor: colors.floTeal + '12', borderColor: colors.floTeal + '2E' }]}>
            <Ionicons name="nutrition-outline" size={18} color={colors.floTeal} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.nutTitle, { color: colors.text }]}>Beslenme notu</Text>
              <Text style={[styles.nutText, { color: colors.textSecondary }]}>{currentPhase.nutrition}</Text>
            </View>
          </View>
        </View>
      </RevealView>

      <MedicalDisclaimer />
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  banner: {
    marginBottom: 14,
  },
  phaseChips: {
    gap: 8,
    paddingBottom: 12,
  },
  phaseChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1,
  },
  phaseChipText: {
    fontSize: 12.5,
    fontFamily: Fonts.sansSemiBold,
  },
  heroCard: {
    padding: 18,
    borderRadius: 22,
    borderWidth: 1,
    marginBottom: 14,
  },
  energy: {
    fontSize: 14,
    fontFamily: Fonts.sansMedium,
    lineHeight: 20,
    marginBottom: 12,
  },
  whyBox: {
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 16,
  },
  whyTitle: {
    fontSize: 13,
    fontFamily: Fonts.sansBold,
    marginBottom: 4,
  },
  whyDesc: {
    fontSize: 12.5,
    fontFamily: Fonts.sansRegular,
    lineHeight: 18,
  },
  workoutRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    padding: 12,
    borderRadius: 15,
    borderWidth: 1,
    marginBottom: 8,
  },
  workoutIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  workoutName: {
    fontSize: 13.5,
    fontFamily: Fonts.sansBold,
  },
  how: {
    fontSize: 12.5,
    fontFamily: Fonts.sansRegular,
    lineHeight: 18,
    marginTop: 2,
  },
  avoidRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 6,
  },
  avoidText: {
    flex: 1,
    fontSize: 13,
    fontFamily: Fonts.sansRegular,
    lineHeight: 19,
  },
  nutritionBox: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
    padding: 13,
    borderRadius: 15,
    borderWidth: 1,
    marginTop: 12,
  },
  nutTitle: {
    fontSize: 13,
    fontFamily: Fonts.sansBold,
    marginBottom: 3,
  },
  nutText: {
    fontSize: 12.5,
    fontFamily: Fonts.sansRegular,
    lineHeight: 18,
  },
});
