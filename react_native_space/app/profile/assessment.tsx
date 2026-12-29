import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { useAuth } from '@/src/contexts/AuthContext';
import { useAssessment, useSaveAssessment, type AssessmentResult } from '@/src/api/bloomClient';
import { getErrorMessage } from '@/src/api/customFetch';
import { EditorialScreen, EditorialSectionHeader } from '@/src/components/ScreenShell';
import { RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';
import { MedicalDisclaimer } from '@/src/components/MedicalDisclaimer';

interface Option {
  label: string;
  value: string;
}

interface Question {
  id: string;
  field:
    | 'mood'
    | 'goal'
    | 'tryingDuration'
    | 'fertileAwareness'
    | 'cycleRegularity'
    | 'contraceptionPast'
    | 'healthConditions'
    | 'partnerInvolvement';
  title: string;
  subtitle?: string;
  options?: Option[];
  multiple?: boolean;
  type?: 'options' | 'height_weight' | 'age';
}

const QUESTIONS: Question[] = [
  {
    id: 'mood',
    field: 'mood',
    title: 'Kendinizi şu an nasıl hissediyorsunuz?',
    subtitle: 'Bu süreç hem heyecan verici hem yorucu olabilir; yanıtınız içeriğin tonunu ayarlamamıza yardımcı olur.',
    options: [
      { label: 'Heyecan verici bir başlangıç gibi geliyor', value: 'excited' },
      { label: 'Biraz hazırlıksız hissediyorum', value: 'unprepared' },
      { label: 'Endişeli veya gerginim', value: 'anxious' },
      { label: 'Karışık duygular içindeyim', value: 'mixed' },
    ],
  },
  {
    id: 'goal',
    field: 'goal',
    title: 'Uygulamayı hangi amaçla kullanıyorsunuz?',
    subtitle: 'Tahminler ve rehber önerileri bu seçime göre düzenlenir.',
    options: [
      { label: 'Gebe kalmak istiyorum', value: 'ttc' },
      { label: 'Genel döngü ve sağlık takibi yapıyorum', value: 'track' },
      { label: 'Doğal korunma ve farkındalık istiyorum', value: 'natural' },
    ],
  },
  {
    id: 'tryingDuration',
    field: 'tryingDuration',
    title: 'Ne süredir gebe kalmaya çalışıyorsunuz?',
    subtitle: 'Deneme süresi, ne zaman uzman değerlendirmesi önerileceğini belirler.',
    options: [
      { label: 'Yeni başladım', value: 'new' },
      { label: '0 ila 3 ay', value: '0-3' },
      { label: '3 ila 6 ay', value: '3-6' },
      { label: '6 ay ila 1 yıl', value: '6-12' },
      { label: 'Bir yıldan fazla', value: '12plus' },
    ],
  },
  {
    id: 'fertileAwareness',
    field: 'fertileAwareness',
    title: 'Doğurgan döneminizi takip ediyor musunuz?',
    options: [
      { label: 'Evet, takip ediyorum', value: 'yes' },
      { label: 'Hayır, henüz etmiyorum', value: 'no' },
      { label: 'Doğurgan dönemimi bilmiyorum', value: 'unknown' },
    ],
  },
  {
    id: 'cycleRegularity',
    field: 'cycleRegularity',
    title: 'Adetleriniz düzenli mi?',
    subtitle: 'Düzenli döngülerde iki adet arası gün sayısı her ay birbirine yakındır.',
    options: [
      { label: 'Evet, düzenli', value: 'regular' },
      { label: 'Hayır, düzensiz', value: 'irregular' },
      { label: 'Emin değilim', value: 'unknown' },
    ],
  },
  {
    id: 'contraceptionPast',
    field: 'contraceptionPast',
    title: 'Son 6 ay içinde doğum kontrol yöntemi kullandınız mı?',
    subtitle: 'Bazı yöntemler bırakıldıktan sonra döngünün oturması birkaç ay sürebilir.',
    options: [
      { label: 'Hayır', value: 'none' },
      { label: 'Hâlâ kullanıyorum', value: 'current' },
      { label: 'Doğum kontrol hapı', value: 'pill' },
      { label: 'Hormonal spiral', value: 'hormonal_iud' },
      { label: 'Kondom veya hormonal olmayan yöntem', value: 'barrier' },
      { label: 'Yanıtlamak istemiyorum', value: 'skip' },
    ],
  },
  {
    id: 'age',
    field: 'mood',
    title: 'Yaşınız kaç?',
    subtitle: 'Yaş, aylık gebe kalma olasılığını etkileyen temel göstergelerden biridir.',
    type: 'age',
  },
  {
    id: 'height_weight',
    field: 'mood',
    title: 'Boy ve kilonuz nedir?',
    subtitle: 'Vücut kitle indeksi, hormon ve yumurtlama dengesi hakkında genel bir fikir verir.',
    type: 'height_weight',
  },
  {
    id: 'healthConditions',
    field: 'healthConditions',
    title: 'Aşağıdaki durumlardan herhangi biri sizde var mı?',
    subtitle: 'Birden fazla seçenek işaretleyebilirsiniz.',
    multiple: true,
    options: [
      { label: 'Endometriozis', value: 'endometriosis' },
      { label: 'Polikistik over sendromu (PCOS)', value: 'pcos' },
      { label: 'Tiroid rahatsızlığı', value: 'thyroid' },
      { label: 'Fibroid (miyom)', value: 'fibroid' },
      { label: 'Emin değilim', value: 'unsure' },
      { label: 'Hayır, bilinen bir sorunum yok', value: 'none' },
    ],
  },
  {
    id: 'partnerInvolvement',
    field: 'partnerInvolvement',
    title: 'Partneriniz bu sürece dahil oluyor mu?',
    options: [
      { label: 'Evet, birlikte takip ediyoruz', value: 'yes' },
      { label: 'Birlikte takip edilebileceğini bilmiyordum', value: 'unaware' },
      { label: 'Partnerim dahil olmayacak', value: 'no' },
      { label: 'Şu anda partnerim yok', value: 'single' },
      { label: 'Hayır', value: 'none' },
    ],
  },
];

const CURRENT_YEAR = new Date().getFullYear();

export default function AssessmentScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { user } = useAuth();

  const { data: existing, isLoading: loadingExisting } = useAssessment();
  const saveAssessment = useSaveAssessment();

  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [conditions, setConditions] = useState<string[]>([]);
  const [heightCm, setHeightCm] = useState(165);
  const [weightKg, setWeightKg] = useState(60);
  const [age, setAge] = useState(28);
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [reviewing, setReviewing] = useState(false);

  useEffect(() => {
    if (!existing) return;
    setResult(existing);
    setReviewing(true);
    if (existing.heightCm) setHeightCm(existing.heightCm);
    if (existing.weightKg) setWeightKg(existing.weightKg);
    if (existing.age) setAge(existing.age);
    if (existing.healthConditions?.length) setConditions(existing.healthConditions);
    setAnswers((prev) => ({
      ...prev,
      ...(existing.goal ? { goal: existing.goal } : {}),
      ...(existing.tryingDuration ? { tryingDuration: existing.tryingDuration } : {}),
      ...(existing.cycleRegularity ? { cycleRegularity: existing.cycleRegularity } : {}),
      ...(existing.contraceptionPast ? { contraceptionPast: existing.contraceptionPast } : {}),
    }));
  }, [existing]);

  useEffect(() => {
    const birthYear = (user as { birthYear?: number } | null)?.birthYear;
    if (birthYear && !existing?.age) setAge(CURRENT_YEAR - birthYear);
  }, [user, existing]);

  const q = QUESTIONS[currentStep];
  const progress = ((currentStep + 1) / QUESTIONS.length) * 100;

  const toggleCondition = (value: string) => {
    triggerHaptic('light');
    setConditions((prev) => {
      if (value === 'none' || value === 'unsure') return prev.includes(value) ? [] : [value];
      const withoutExclusive = prev.filter((c) => c !== 'none' && c !== 'unsure');
      return withoutExclusive.includes(value)
        ? withoutExclusive.filter((c) => c !== value)
        : [...withoutExclusive, value];
    });
  };

  const submit = () => {
    saveAssessment.mutate(
      {
        goal: answers.goal ?? null,
        tryingDuration: answers.tryingDuration ?? null,
        cycleRegularity: answers.cycleRegularity ?? null,
        contraceptionPast: answers.contraceptionPast ?? null,
        healthConditions: conditions.filter((c) => c !== 'none' && c !== 'unsure'),
        heightCm,
        weightKg,
        age,
        answers,
      },
      {
        onSuccess: (data) => {
          triggerHaptic('success');
          setResult(data);
          setReviewing(true);
        },
        onError: (e) => Alert.alert('Hata', getErrorMessage(e, 'Değerlendirme kaydedilemedi.')),
      },
    );
  };

  const handleNext = () => {
    triggerHaptic('light');
    if (currentStep < QUESTIONS.length - 1) {
      setCurrentStep((prev) => prev + 1);
    } else {
      submit();
    }
  };

  const handleBack = () => {
    if (currentStep > 0) setCurrentStep((prev) => prev - 1);
    else router.back();
  };

  const canAdvance =
    q.type === 'height_weight' ||
    q.type === 'age' ||
    (q.multiple ? conditions.length > 0 : !!answers[q.id]);

  if (loadingExisting) {
    return (
      <EditorialScreen kicker="Kişisel özet" title="Doğurganlık değerlendirmesi">
        <ActivityIndicator style={{ marginTop: 48 }} color={colors.primary} />
      </EditorialScreen>
    );
  }

  if (reviewing && result) {
    const score = result.score ?? 0;
    const scoreColor =
      score >= 85
        ? colors.success
        : score >= 65
          ? colors.floTeal
          : score >= 50
            ? colors.warning
            : colors.danger;
    const scoreLabel =
      score >= 85
        ? 'Optimum'
        : score >= 65
          ? 'İyi'
          : score >= 50
            ? 'Geliştirilebilir'
            : 'Değerlendirme önerilir';

    return (
      <EditorialScreen
        kicker="Kişisel özet"
        title="Doğurganlık değerlendirmesi"
        subtitle="Yanıtlarınıza göre hazırlanmış genel tablo"
      >
        <RevealView delay={30}>
          <View style={[styles.scoreCard, { backgroundColor: colors.cardElevated, borderColor: scoreColor + '45' }]}>
            <View style={styles.scoreRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.scoreLabel, { color: colors.textMuted }]}>Genel uyum puanı</Text>
                <Text style={[styles.scoreValue, { color: scoreColor }]}>
                  %{score} · {scoreLabel}
                </Text>
              </View>
              <View style={[styles.scoreIconWrap, { backgroundColor: scoreColor + '18' }]}>
                <Ionicons name="shield-checkmark-outline" size={26} color={scoreColor} />
              </View>
            </View>
            <View style={[styles.scoreBarTrack, { backgroundColor: colors.border }]}>
              <View style={[styles.scoreBarFill, { width: `${score}%`, backgroundColor: scoreColor }]} />
            </View>
            <Text style={[styles.scoreNote, { color: colors.textSecondary }]}>
              Bu değer yaş, vücut kitle indeksi, döngü düzeni, deneme süresi ve paylaştığınız sağlık bilgileri üzerinden hesaplanır.
            </Text>
            {result.bmi !== null ? (
              <View style={[styles.bmiPill, { backgroundColor: colors.background, borderColor: colors.border }]}>
                <Ionicons name="body-outline" size={15} color={colors.textMuted} />
                <Text style={[styles.bmiText, { color: colors.textSecondary }]}>
                  Vücut kitle indeksi: {result.bmi}
                </Text>
              </View>
            ) : null}
          </View>
        </RevealView>

        {result.insights.length > 0 ? (
          <RevealView delay={70}>
            <EditorialSectionHeader title="Verilerinizin söyledikleri" />
            {result.insights.map((text, idx) => (
              <View
                key={idx}
                style={[styles.insightRow, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <Ionicons name="analytics-outline" size={17} color={colors.floTeal} />
                <Text style={[styles.insightText, { color: colors.textSecondary }]}>{text}</Text>
              </View>
            ))}
          </RevealView>
        ) : null}

        {result.recommendations.length > 0 ? (
          <RevealView delay={110}>
            <EditorialSectionHeader title="Size özel öneriler" />
            {result.recommendations.map((text, idx) => (
              <View
                key={idx}
                style={[styles.insightRow, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <Ionicons name="checkmark-circle-outline" size={17} color={colors.primary} />
                <Text style={[styles.insightText, { color: colors.textSecondary }]}>{text}</Text>
              </View>
            ))}
          </RevealView>
        ) : null}

        <RevealView delay={140} style={styles.resultActions}>
          <SpringButton
            title="Gebe kalma rehberini aç"
            icon="book-outline"
            onPress={() => router.push('/period/fertility-guide')}
          />
          <SpringButton
            title="Yanıtlarımı güncelle"
            icon="refresh-outline"
            variant="secondary"
            onPress={() => {
              setReviewing(false);
              setCurrentStep(0);
            }}
          />
        </RevealView>

        <MedicalDisclaimer />
      </EditorialScreen>
    );
  }

  return (
    <EditorialScreen
      kicker={`Soru ${currentStep + 1} / ${QUESTIONS.length}`}
      title={q.title}
      subtitle={q.subtitle}
      onBack={handleBack}
      rightAction={
        <Pressable onPress={handleNext} hitSlop={8} style={styles.skipBtn}>
          <Text style={[styles.skipText, { color: colors.textMuted }]}>Atla</Text>
        </Pressable>
      }
      footer={
        <SpringButton
          title={currentStep === QUESTIONS.length - 1 ? 'Analizi tamamla' : 'İleri'}
          icon={currentStep === QUESTIONS.length - 1 ? 'checkmark-outline' : 'arrow-forward-outline'}
          onPress={handleNext}
          disabled={!canAdvance || saveAssessment.isPending}
          loading={saveAssessment.isPending}
        />
      }
    >
      <View style={[styles.progressContainer, { backgroundColor: colors.border }]}>
        <View style={[styles.progressBar, { width: `${progress}%`, backgroundColor: colors.primary }]} />
      </View>

      {q.options ? (
        <View style={styles.optionsList}>
          {q.options.map((opt) => {
            const isSelected = q.multiple ? conditions.includes(opt.value) : answers[q.id] === opt.value;
            return (
              <Pressable
                key={opt.value}
                style={[
                  styles.optionCard,
                  {
                    backgroundColor: isSelected ? colors.primary + '14' : colors.cardElevated,
                    borderColor: isSelected ? colors.primary : colors.border,
                  },
                ]}
                onPress={() => {
                  if (q.multiple) {
                    toggleCondition(opt.value);
                  } else {
                    triggerHaptic('light');
                    setAnswers((prev) => ({ ...prev, [q.id]: opt.value }));
                  }
                }}
              >
                <Text
                  style={[
                    styles.optionText,
                    {
                      color: isSelected ? colors.primary : colors.text,
                      fontFamily: isSelected ? Fonts.sansBold : Fonts.sansMedium,
                    },
                  ]}
                >
                  {opt.label}
                </Text>
                <Ionicons
                  name={
                    isSelected
                      ? q.multiple
                        ? 'checkbox'
                        : 'checkmark-circle'
                      : 'ellipse-outline'
                  }
                  size={21}
                  color={isSelected ? colors.primary : colors.border}
                />
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {q.type === 'age' ? (
        <View style={styles.pickerBox}>
          <View style={[styles.stepperCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
            <Text style={[styles.stepperLabel, { color: colors.textMuted }]}>Yaşınız</Text>
            <Text style={[styles.stepperBigValue, { color: colors.text }]}>{age}</Text>
            <View style={styles.stepperBtns}>
              <Pressable
                style={[styles.stepperBtn, { backgroundColor: colors.background, borderColor: colors.border }]}
                onPress={() => {
                  triggerHaptic('light');
                  setAge((prev) => Math.max(15, prev - 1));
                }}
              >
                <Ionicons name="remove" size={22} color={colors.text} />
              </Pressable>
              <Pressable
                style={[styles.stepperBtn, { backgroundColor: colors.primary + '1A', borderColor: colors.primary + '40' }]}
                onPress={() => {
                  triggerHaptic('light');
                  setAge((prev) => Math.min(60, prev + 1));
                }}
              >
                <Ionicons name="add" size={22} color={colors.primary} />
              </Pressable>
            </View>
          </View>
        </View>
      ) : null}

      {q.type === 'height_weight' ? (
        <View style={styles.pickerBox}>
          <View style={[styles.stepperCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
            <Text style={[styles.stepperLabel, { color: colors.textMuted }]}>Boyunuz</Text>
            <Text style={[styles.stepperBigValue, { color: colors.text }]}>{heightCm} cm</Text>
            <View style={styles.stepperBtns}>
              <Pressable
                style={[styles.stepperBtn, { backgroundColor: colors.background, borderColor: colors.border }]}
                onPress={() => {
                  triggerHaptic('light');
                  setHeightCm((prev) => Math.max(120, prev - 1));
                }}
              >
                <Ionicons name="remove" size={22} color={colors.text} />
              </Pressable>
              <Pressable
                style={[styles.stepperBtn, { backgroundColor: colors.primary + '1A', borderColor: colors.primary + '40' }]}
                onPress={() => {
                  triggerHaptic('light');
                  setHeightCm((prev) => Math.min(220, prev + 1));
                }}
              >
                <Ionicons name="add" size={22} color={colors.primary} />
              </Pressable>
            </View>
          </View>

          <View style={[styles.stepperCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
            <Text style={[styles.stepperLabel, { color: colors.textMuted }]}>Kilonuz</Text>
            <Text style={[styles.stepperBigValue, { color: colors.text }]}>{weightKg} kg</Text>
            <View style={styles.stepperBtns}>
              <Pressable
                style={[styles.stepperBtn, { backgroundColor: colors.background, borderColor: colors.border }]}
                onPress={() => {
                  triggerHaptic('light');
                  setWeightKg((prev) => Math.max(35, prev - 1));
                }}
              >
                <Ionicons name="remove" size={22} color={colors.text} />
              </Pressable>
              <Pressable
                style={[styles.stepperBtn, { backgroundColor: colors.primary + '1A', borderColor: colors.primary + '40' }]}
                onPress={() => {
                  triggerHaptic('light');
                  setWeightKg((prev) => Math.min(200, prev + 1));
                }}
              >
                <Ionicons name="add" size={22} color={colors.primary} />
              </Pressable>
            </View>
          </View>
        </View>
      ) : null}
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  skipBtn: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  skipText: {
    fontSize: 13.5,
    fontFamily: Fonts.sansSemiBold,
  },
  progressContainer: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 18,
  },
  progressBar: {
    height: '100%',
    borderRadius: 3,
  },
  optionsList: {
    gap: 10,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
  },
  optionText: {
    fontSize: 14.5,
    flex: 1,
    paddingRight: 10,
    lineHeight: 20,
  },
  pickerBox: {
    gap: 14,
    marginTop: 6,
  },
  stepperCard: {
    padding: 22,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
  },
  stepperLabel: {
    fontSize: 13,
    fontFamily: Fonts.sansSemiBold,
  },
  stepperBigValue: {
    fontSize: 34,
    fontFamily: Fonts.serifBold,
    marginVertical: 10,
  },
  stepperBtns: {
    flexDirection: 'row',
    gap: 18,
  },
  stepperBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreCard: {
    padding: 20,
    borderRadius: 22,
    borderWidth: 1,
    marginBottom: 18,
  },
  scoreRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  scoreLabel: {
    fontSize: 12.5,
    fontFamily: Fonts.sansSemiBold,
  },
  scoreValue: {
    fontSize: 22,
    fontFamily: Fonts.serifBold,
    marginTop: 2,
  },
  scoreIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreBarTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 12,
  },
  scoreBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  scoreNote: {
    fontSize: 13,
    fontFamily: Fonts.sansRegular,
    lineHeight: 19,
  },
  bmiPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    alignSelf: 'flex-start',
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  bmiText: {
    fontSize: 12.5,
    fontFamily: Fonts.sansSemiBold,
  },
  insightRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 8,
  },
  insightText: {
    flex: 1,
    fontSize: 13,
    fontFamily: Fonts.sansRegular,
    lineHeight: 19,
  },
  resultActions: {
    gap: 10,
    marginTop: 14,
    marginBottom: 12,
  },
});
