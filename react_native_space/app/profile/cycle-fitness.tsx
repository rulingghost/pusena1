import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import { usePeriodControllerGet, usePregnancyControllerGet } from '@/src/api/generated/api';
import { useAuth } from '@/src/contexts/AuthContext';
import { isMaleUser } from '@/src/utils/gender';
import { FITNESS_PHASES, resolvePhase } from '@/src/data/cycleFitness';
import { ageInDays, loadBabyProfile } from '@/src/data/babyProfile';
import {
  EditorialScreen,
  EditorialSectionHeader,
  IllustratedBanner,
} from '@/src/components/ScreenShell';
import { AnimatedExerciseFigure } from '@/src/components/ExerciseAnimations';
import { RevealView, triggerHaptic } from '@/src/components/MotionKit';
import { MedicalDisclaimer } from '@/src/components/MedicalDisclaimer';

export default function CycleFitnessScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const male = isMaleUser(user);

  const { data: period } = usePeriodControllerGet({ query: { retry: false, enabled: !male } });
  const { data: preg } = usePregnancyControllerGet({ query: { retry: false, enabled: !male } });
  const [birthDays, setBirthDays] = useState<number | null>(null);
  const [expandedIdx, setExpandedIdx] = useState<number | null>(0);

  useEffect(() => {
    void loadBabyProfile(user?.id).then((p) => setBirthDays(ageInDays(p.birthDate)));
  }, [user?.id]);

  const cycleDay = period?.currentCycle?.currentCycleDay ?? null;
  const periodLength = period?.currentCycle?.periodLength ?? 5;
  const cycleLength = period?.currentCycle?.cycleLength ?? period?.averageCycleLength ?? 28;
  const isPregnant = Boolean(preg?.isActive);
  const isPostpartum = birthDays != null && birthDays >= 0 && birthDays <= 42;

  // Strictly show ONLY today's active phase — never future/other phases
  const activePhaseId = resolvePhase({
    isPregnant,
    isPostpartum,
    cycleDay,
    periodLength,
    cycleLength,
  });
  const currentPhase = FITNESS_PHASES.find((p) => p.id === activePhaseId) ?? FITNESS_PHASES[0];

  const todaySummary = useMemo(() => {
    if (male) return 'Partnerinin bugünkü dönemine destek hareket rehberi';
    if (isPostpartum) return `Doğum sonrası ${birthDays}. gün · yalnızca iyileşme odaklı`;
    if (isPregnant) return `Gebelik ${preg?.currentWeek}. hafta · konuşma temposu`;
    if (cycleDay == null) return 'Bugünkü evreni netleştirmek için Döngü sekmesinden tarih ekleyebilirsin';
    return `Bugün döngünün ${cycleDay}. günü · ${currentPhase.shortName}`;
  }, [male, isPostpartum, isPregnant, birthDays, preg?.currentWeek, cycleDay, currentPhase.shortName]);

  const exactDayRangeHint = useMemo(() => {
    if (activePhaseId === 'menstrual') {
      return `Reglin ilk 1–${periodLength}. günleri`;
    }
    if (activePhaseId === 'follicular') {
      const ovDay = Math.max(periodLength + 2, cycleLength - 14);
      return `Regl bitiminden yumurtlamaya (${periodLength + 1}–${Math.max(periodLength + 2, ovDay - 2)}. günler)`;
    }
    if (activePhaseId === 'ovulation') {
      const ovDay = Math.max(periodLength + 2, cycleLength - 14);
      return `Yumurtlama penceresi (${ovDay - 1}–${ovDay + 1}. günler)`;
    }
    if (activePhaseId === 'luteal') {
      const ovDay = Math.max(periodLength + 2, cycleLength - 14);
      return `Yumurtlama sonrası (${ovDay + 2}–${cycleLength}. günler)`;
    }
    return currentPhase.dayHint;
  }, [activePhaseId, periodLength, cycleLength, currentPhase.dayHint]);

  return (
    <EditorialScreen
      kicker="Bugünkü evrene özel"
      title="Döngüye göre hareket"
      subtitle={todaySummary}
    >
      {/* Active Phase Editorial Banner */}
      <RevealView delay={20}>
        <IllustratedBanner
          image={AppImages.artYogaFlow}
          kicker={`BUGÜN · ${currentPhase.intensity.toUpperCase()}`}
          title={currentPhase.title}
          subtitle={exactDayRangeHint}
          height={164}
          style={styles.banner}
        />
      </RevealView>

      {/* Plain-Turkish "Bu evre ne demek?" Definition Card */}
      <RevealView delay={55}>
        <View
          style={[
            styles.definitionCard,
            { backgroundColor: colors.cardElevated, borderColor: colors.border },
          ]}
        >
          <View style={styles.defHeader}>
            <View style={[styles.defBadge, { backgroundColor: colors.accentLight }]}>
              <Ionicons name="sparkles-outline" size={16} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.defKicker, { color: colors.primary }]}>BUGÜNKÜ EVREN NEDİR?</Text>
              <Text style={[styles.defTitle, { color: colors.text }]}>
                {currentPhase.shortName} · {exactDayRangeHint}
              </Text>
            </View>
          </View>

          <Text style={[styles.defBody, { color: colors.text }]}>
            {currentPhase.plainDefinition}
          </Text>

          <View style={[styles.hormoneBox, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
            <Text style={[styles.hormoneLabel, { color: colors.text }]}>Neden bugün bu tempo?</Text>
            <Text style={[styles.hormoneDesc, { color: colors.textSecondary }]}>
              {currentPhase.hormone}
            </Text>
          </View>
        </View>
      </RevealView>

      {/* Animated Human-Figure Exercise Cards */}
      <RevealView delay={95}>
        <EditorialSectionHeader
          title="Bugün önerilen hareketler"
          subtitle="Hareketi büyütüp adım adım görmek için karta dokun"
        />

        {currentPhase.workouts.map((w, i) => {
          const isExpanded = expandedIdx === i;
          return (
            <Pressable
              key={w.name}
              onPress={() => {
                triggerHaptic('selection');
                setExpandedIdx(isExpanded ? null : i);
              }}
              style={[
                styles.workoutCard,
                {
                  backgroundColor: colors.card,
                  borderColor: isExpanded ? colors.primary : colors.border,
                },
              ]}
            >
              <View style={styles.workoutTopRow}>
                <AnimatedExerciseFigure type={w.animType} size={84} />

                <View style={{ flex: 1, gap: 4 }}>
                  <View style={styles.workoutMetaRow}>
                    <View style={[styles.durationPill, { backgroundColor: colors.accentLight }]}>
                      <Ionicons name="time-outline" size={12} color={colors.primary} />
                      <Text style={[styles.durationText, { color: colors.primary }]}>
                        {w.minutes}
                      </Text>
                    </View>
                    <Text style={[styles.targetAreaText, { color: colors.floTeal }]} numberOfLines={1}>
                      {w.targetArea}
                    </Text>
                  </View>

                  <Text style={[styles.workoutName, { color: colors.text }]}>{w.name}</Text>
                  <Text style={[styles.howText, { color: colors.textSecondary }]}>{w.how}</Text>

                  <View style={styles.expandHintRow}>
                    <Text style={[styles.expandHintText, { color: colors.primary }]}>
                      {isExpanded ? 'Adımları gizle' : 'Nasıl yapılır? (Adım adım)'}
                    </Text>
                    <Ionicons
                      name={isExpanded ? 'chevron-up' : 'chevron-down'}
                      size={14}
                      color={colors.primary}
                    />
                  </View>
                </View>
              </View>

              {isExpanded && (
                <View style={[styles.stepsBox, { borderTopColor: colors.border }]}>
                  <View style={styles.bigDemoWrap}>
                    <AnimatedExerciseFigure type={w.animType} size={124} />
                    <Text style={[styles.bigDemoCaption, { color: colors.textMuted }]}>
                      Hareket akışını sakin nefesle eşleştir
                    </Text>
                  </View>

                  {w.steps.map((st, sIdx) => (
                    <View key={sIdx} style={styles.stepRow}>
                      <View style={[styles.stepNumCircle, { backgroundColor: colors.floTealLight }]}>
                        <Text style={[styles.stepNumText, { color: colors.floTeal }]}>
                          {sIdx + 1}
                        </Text>
                      </View>
                      <Text style={[styles.stepText, { color: colors.text }]}>{st}</Text>
                    </View>
                  ))}
                </View>
              )}
            </Pressable>
          );
        })}
      </RevealView>

      {/* Avoid & Nutrition Card */}
      <RevealView delay={135}>
        <View style={[styles.extraCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.extraHeading, { color: colors.text }]}>Bugün kaçınman gerekenler</Text>
          {currentPhase.avoid.map((a, i) => (
            <View key={i} style={styles.avoidRow}>
              <Ionicons name="remove-circle-outline" size={16} color={colors.warning} />
              <Text style={[styles.avoidText, { color: colors.textSecondary }]}>{a}</Text>
            </View>
          ))}

          <View
            style={[
              styles.nutritionBox,
              { backgroundColor: colors.floTealLight, borderColor: colors.floTeal + '35' },
            ]}
          >
            <Ionicons name="nutrition-outline" size={18} color={colors.floTeal} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.nutTitle, { color: colors.text }]}>Bugün için beslenme notu</Text>
              <Text style={[styles.nutText, { color: colors.textSecondary }]}>
                {currentPhase.nutrition}
              </Text>
            </View>
          </View>
        </View>
      </RevealView>

      <MedicalDisclaimer />
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  banner: { marginBottom: 14 },
  definitionCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    marginBottom: 18,
    gap: 11,
  },
  defHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  defBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  defKicker: {
    fontFamily: Fonts.sansBold,
    fontSize: 10,
    letterSpacing: 0.9,
    marginBottom: 2,
  },
  defTitle: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 17,
  },
  defBody: {
    fontFamily: Fonts.sansMedium,
    fontSize: 13.8,
    lineHeight: 20.5,
  },
  hormoneBox: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    gap: 3,
  },
  hormoneLabel: {
    fontFamily: Fonts.sansBold,
    fontSize: 12.5,
  },
  hormoneDesc: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12.5,
    lineHeight: 18.5,
  },
  workoutCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 13,
    marginBottom: 11,
  },
  workoutTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  workoutMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  durationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  durationText: {
    fontFamily: Fonts.sansBold,
    fontSize: 11,
  },
  targetAreaText: {
    flex: 1,
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11,
  },
  workoutName: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 16,
  },
  howText: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12.5,
    lineHeight: 18,
  },
  expandHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  expandHintText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11.8,
  },
  stepsBox: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 9,
  },
  bigDemoWrap: {
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  bigDemoCaption: {
    fontFamily: Fonts.sansMedium,
    fontSize: 11.5,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
  },
  stepNumCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepNumText: {
    fontFamily: Fonts.sansBold,
    fontSize: 11.5,
  },
  stepText: {
    flex: 1,
    fontFamily: Fonts.sansRegular,
    fontSize: 13,
    lineHeight: 19,
  },
  extraCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    marginTop: 4,
    marginBottom: 14,
    gap: 8,
  },
  extraHeading: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 16.5,
    marginBottom: 2,
  },
  avoidRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  avoidText: {
    flex: 1,
    fontFamily: Fonts.sansRegular,
    fontSize: 13,
    lineHeight: 19,
  },
  nutritionBox: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
    padding: 13,
    borderRadius: 15,
    borderWidth: 1,
    marginTop: 8,
  },
  nutTitle: {
    fontFamily: Fonts.sansBold,
    fontSize: 13,
    marginBottom: 2,
  },
  nutText: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12.5,
    lineHeight: 18.5,
  },
});
