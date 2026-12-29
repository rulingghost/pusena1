import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import { usePregnancyControllerGet } from '@/src/api/generated/api';
import { useAuth } from '@/src/contexts/AuthContext';
import { EditorialScreen, EditorialSectionHeader } from '@/src/components/ScreenShell';
import { BreathingLotusVisual } from '@/src/components/AnimatedVisuals';
import {
  CelebrationBurst,
  RevealView,
  SpringButton,
  triggerHaptic,
} from '@/src/components/MotionKit';
import { MedicalDisclaimer } from '@/src/components/MedicalDisclaimer';

type Mode = '478' | 'box' | 'labor';
type BreathPhase = 'inhale' | 'hold' | 'exhale' | 'idle';

interface BreathStep {
  key: string;
  phase: Exclude<BreathPhase, 'idle'>;
  title: string;
  cue: string;
  seconds: number;
}

const MODES: Record<
  Mode,
  {
    label: string;
    rhythm: string;
    icon: keyof typeof Ionicons.glyphMap;
    about: string;
    benefit: string;
    steps: BreathStep[];
  }
> = {
  '478': {
    label: '4-7-8 Sakinlik',
    rhythm: '4 · 7 · 8 sn',
    icon: 'moon-outline',
    benefit: 'Akşam gevşemesi & uyku',
    about:
      'Sinir sistemini parasempatik moda geçiren yavaş ritim. Baş dönmesi hissedersen süreyi zorlamadan doğal nefesine dön.',
    steps: [
      { key: 'inhale', phase: 'inhale', title: 'Burundan al', cue: 'Karnın yumuşakça şişsin, omuzlar düşük kalsın', seconds: 4 },
      { key: 'hold', phase: 'hold', title: 'Nazikçe tut', cue: 'Boğazını ve çeneni sıkmadan sakince bekle', seconds: 7 },
      { key: 'exhale', phase: 'exhale', title: 'Ağızdan bırak', cue: 'Tüm gerginliği uzun ve yumuşak bir nefesle ver', seconds: 8 },
    ],
  },
  box: {
    label: 'Kutu nefesi',
    rhythm: '4 · 4 · 4 · 4 sn',
    icon: 'square-outline',
    benefit: 'Stres & odaklanma',
    about:
      'Dört eşit fazdan oluşan denge nefesi. Kaygı, gerginlik veya gün içi yoğunlukta nabzı hızlıca dengeler.',
    steps: [
      { key: 'in', phase: 'inhale', title: 'Derin al', cue: 'Göğüs ve karın birlikte dengeli açılsın', seconds: 4 },
      { key: 'hold1', phase: 'hold', title: 'Dolu tut', cue: 'Sakin kal, yüz kaslarını gevşet', seconds: 4 },
      { key: 'out', phase: 'exhale', title: 'Yavaşça ver', cue: 'Akciğerlerini eşit hızda boşalt', seconds: 4 },
      { key: 'hold2', phase: 'hold', title: 'Boş bekle', cue: 'Yeni nefes öncesi dingin bir duraksama', seconds: 4 },
    ],
  },
  labor: {
    label: 'Dalga nefesi',
    rhythm: '4 · 6 sn',
    icon: 'water-outline',
    benefit: 'Kramp & kasılma rahatlatma',
    about:
      'Nefes tutmadan yalnızca uzun nefes vermeye odaklanır. Regl krampları ve doğum kasılmaları sırasında bedeni yumuşatır.',
    steps: [
      { key: 'in', phase: 'inhale', title: 'Yavaşça al', cue: 'Burundan sakin ve akıcı nefes al', seconds: 4 },
      { key: 'out', phase: 'exhale', title: 'Uzun bırak', cue: 'Dudaklarını aralayıp üfler gibi uzun ver', seconds: 6 },
    ],
  },
};

const CYCLE_CHOICES = [3, 5, 8] as const;

export default function BreathingExerciseScreen() {
  const { colors, isDark } = useTheme();
  const { user } = useAuth();
  const { data: pregnancy } = usePregnancyControllerGet({
    query: { retry: false, enabled: user?.gender !== 'MALE' },
  });
  const week = (pregnancy as { currentWeek?: number } | undefined)?.currentWeek;

  const [mode, setMode] = useState<Mode>('478');
  const [targetCycles, setTargetCycles] = useState<number>(5);
  const [focusMode, setFocusMode] = useState(false);
  const cfg = MODES[mode];

  const [isActive, setIsActive] = useState(false);
  const [step, setStep] = useState(0);
  const [timerSeconds, setTimerSeconds] = useState(cfg.steps[0].seconds);
  const [completedCycles, setCompletedCycles] = useState(0);
  const [celebrateKey, setCelebrateKey] = useState(0);

  useEffect(() => {
    setIsActive(false);
    setStep(0);
    setTimerSeconds(MODES[mode].steps[0].seconds);
    setCompletedCycles(0);
  }, [mode, targetCycles]);

  useEffect(() => {
    if (!isActive) return;
    const interval = setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev > 1) return prev - 1;
        const nextStep = (step + 1) % cfg.steps.length;
        if (nextStep === 0) {
          setCompletedCycles((c) => {
            const next = c + 1;
            if (next >= targetCycles) {
              setIsActive(false);
              setCelebrateKey((k) => k + 1);
              triggerHaptic('success');
            }
            return next;
          });
        }
        setStep(nextStep);
        triggerHaptic('light');
        return cfg.steps[nextStep].seconds;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isActive, step, cfg, targetCycles]);

  const current = cfg.steps[step];
  const lotusPhase: BreathPhase = !isActive ? 'idle' : current.phase;
  const elapsedInStep = current.seconds - timerSeconds + 1;
  const stepProgress = isActive ? Math.min(1, elapsedInStep / current.seconds) : 0;

  const totalCycleSeconds = cfg.steps.reduce((acc, s) => acc + s.seconds, 0);
  const estMinutes = Math.max(1, Math.round((totalCycleSeconds * targetCycles) / 60));

  const pregNote = week
    ? `${week}. hafta: sırtüstü uzanmadan, rahat oturarak veya yan yatarak eşlik et.`
    : 'Zihni ve sinir sistemini sakinleştiren rehberli nefes ritimleri';

  const handleToggle = () => {
    triggerHaptic('medium');
    if (!isActive) {
      if (completedCycles >= targetCycles) {
        setCompletedCycles(0);
      }
      setStep(0);
      setTimerSeconds(cfg.steps[0].seconds);
    }
    setIsActive((prev) => !prev);
  };

  const handleReset = () => {
    triggerHaptic('selection');
    setIsActive(false);
    setStep(0);
    setTimerSeconds(cfg.steps[0].seconds);
    setCompletedCycles(0);
  };

  const phaseDotColor = (p: Exclude<BreathPhase, 'idle'>) =>
    p === 'inhale' ? colors.floTeal : p === 'hold' ? colors.accent : colors.primary;

  return (
    <EditorialScreen
      kicker="Nefes & dinginlik"
      title="Nefes seansı"
      subtitle={pregNote}
      rightAction={
        <Pressable
          onPress={() => {
            triggerHaptic('selection');
            setFocusMode((f) => !f);
          }}
          style={[
            styles.focusToggle,
            {
              backgroundColor: focusMode ? colors.primary : colors.card,
              borderColor: focusMode ? colors.primaryDark : colors.border,
            },
          ]}
          accessibilityLabel="Odak modu"
        >
          <Ionicons
            name={focusMode ? 'eye-off-outline' : 'sparkles-outline'}
            size={16}
            color={focusMode ? '#FFFFFF' : colors.primary}
          />
          <Text
            style={[
              styles.focusToggleText,
              { color: focusMode ? '#FFFFFF' : colors.text },
            ]}
          >
            Odak
          </Text>
        </Pressable>
      }
    >
      <CelebrationBurst triggerKey={celebrateKey} />

      {/* Atmospheric Watercolor Hero Header (hidden in Focus Mode) */}
      {!focusMode && (
        <RevealView delay={20}>
          <View style={[styles.heroBanner, { borderColor: colors.border }]}>
            <Image
              source={AppImages.artBreathingZen}
              style={styles.heroImg}
              resizeMode="cover"
            />
            <LinearGradient
              colors={['rgba(18,16,24,0.12)', 'rgba(18,16,24,0.72)']}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.heroOverlay}>
              <View style={styles.heroTopPill}>
                <Text style={styles.heroTopPillText}>{cfg.benefit}</Text>
              </View>
              <Text style={styles.heroTitle}>{cfg.label}</Text>
              <Text style={styles.heroSub}>
                {cfg.rhythm} · {targetCycles} döngü (~{estMinutes} dk)
              </Text>
            </View>
          </View>
        </RevealView>
      )}

      {/* Mode Cards */}
      {!focusMode && (
        <RevealView delay={45} style={styles.modeGrid}>
          {(Object.keys(MODES) as Mode[]).map((id) => {
            const m = MODES[id];
            const active = mode === id;
            return (
              <Pressable
                key={id}
                onPress={() => {
                  triggerHaptic('selection');
                  setMode(id);
                }}
                style={[
                  styles.modeCard,
                  {
                    backgroundColor: active ? colors.primary : colors.card,
                    borderColor: active ? colors.primaryDark : colors.border,
                  },
                ]}
              >
                <View
                  style={[
                    styles.modeIconWrap,
                    {
                      backgroundColor: active
                        ? 'rgba(255,255,255,0.2)'
                        : colors.accentLight,
                    },
                  ]}
                >
                  <Ionicons
                    name={m.icon}
                    size={16}
                    color={active ? '#FFFFFF' : colors.primary}
                  />
                </View>
                <Text
                  style={[
                    styles.modeLabel,
                    { color: active ? '#FFFFFF' : colors.text },
                  ]}
                  numberOfLines={1}
                >
                  {m.label}
                </Text>
                <Text
                  style={[
                    styles.modeRhythm,
                    { color: active ? 'rgba(255,255,255,0.85)' : colors.textMuted },
                  ]}
                >
                  {m.rhythm}
                </Text>
              </Pressable>
            );
          })}
        </RevealView>
      )}

      {/* Luminous Breathing Stage */}
      <RevealView delay={75} style={styles.stageCardWrap}>
        <View
          style={[
            styles.stageCard,
            {
              backgroundColor: colors.cardElevated,
              borderColor: colors.border,
            },
          ]}
        >
          {/* Cycle count selector pill bar */}
          <View style={styles.cycleHeaderRow}>
            <Text style={[styles.cycleHeaderLabel, { color: colors.textMuted }]}>
              Döngü sayısı
            </Text>
            <View style={[styles.cycleSegWrap, { backgroundColor: colors.inputBg }]}>
              {CYCLE_CHOICES.map((cnt) => {
                const sel = targetCycles === cnt;
                return (
                  <Pressable
                    key={cnt}
                    disabled={isActive}
                    onPress={() => {
                      triggerHaptic('selection');
                      setTargetCycles(cnt);
                    }}
                    style={[
                      styles.cycleSegBtn,
                      sel && { backgroundColor: colors.card },
                    ]}
                  >
                    <Text
                      style={[
                        styles.cycleSegText,
                        {
                          color: sel ? colors.primary : colors.textMuted,
                          fontFamily: sel ? Fonts.sansBold : Fonts.sansMedium,
                        },
                      ]}
                    >
                      {cnt} tur
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <BreathingLotusVisual
            phase={lotusPhase}
            durationMs={current.seconds * 1000}
            label={
              isActive
                ? current.title
                : completedCycles >= targetCycles
                  ? 'Tamamlandı'
                  : 'Başlamaya hazır'
            }
            subHint={isActive ? `${current.seconds} sn fazı` : cfg.rhythm}
            countdown={isActive ? timerSeconds : null}
            stepProgress={stepProgress}
          />

          {/* Live coaching cue */}
          <View
            style={[
              styles.cueBanner,
              {
                backgroundColor: isDark
                  ? 'rgba(255,255,255,0.05)'
                  : colors.inputBg,
              },
            ]}
          >
            <Text style={[styles.cueText, { color: colors.textSecondary }]}>
              {isActive
                ? current.cue
                : completedCycles >= targetCycles
                  ? 'Harika bir seans tamamladın. Bir an oturup bedenindeki dinginliği hisset.'
                  : cfg.about}
            </Text>
          </View>

          {/* Proportional Visual Rhythm Timeline */}
          <View style={styles.timelineWrap}>
            {cfg.steps.map((s, idx) => {
              const active = isActive && idx === step;
              const tone = phaseDotColor(s.phase);
              return (
                <View
                  key={s.key}
                  style={[
                    styles.timelineSegment,
                    {
                      flex: s.seconds,
                      backgroundColor: active ? tone + '24' : colors.inputBg,
                      borderColor: active ? tone : colors.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.timelineDot,
                      { backgroundColor: active ? tone : colors.textMuted + '55' },
                    ]}
                  />
                  <Text
                    style={[
                      styles.timelineSec,
                      { color: active ? tone : colors.text },
                    ]}
                  >
                    {s.seconds}s
                  </Text>
                  <Text
                    style={[styles.timelineLabel, { color: colors.textMuted }]}
                    numberOfLines={1}
                  >
                    {s.title}
                  </Text>
                </View>
              );
            })}
          </View>

          {/* Completed cycle orbs */}
          <View style={styles.dotsRow}>
            {Array.from({ length: targetCycles }).map((_, i) => {
              const done = i < completedCycles;
              const currentOrb = isActive && i === completedCycles;
              return (
                <View
                  key={i}
                  style={[
                    styles.cycleDot,
                    {
                      backgroundColor: done
                        ? colors.floTeal
                        : currentOrb
                          ? colors.primary
                          : colors.border,
                      width: currentOrb ? 18 : 8,
                    },
                  ]}
                />
              );
            })}
          </View>

          <View style={styles.ctaRow}>
            <SpringButton
              title={
                isActive
                  ? 'Duraklat'
                  : completedCycles >= targetCycles
                    ? 'Yeniden başlat'
                    : 'Seansı başlat'
              }
              icon={isActive ? 'pause-outline' : 'play-outline'}
              variant={isActive ? 'secondary' : 'primary'}
              onPress={handleToggle}
              style={{ flex: 1 }}
            />
            {(isActive || completedCycles > 0) && (
              <Pressable
                onPress={handleReset}
                style={[
                  styles.resetBtn,
                  { backgroundColor: colors.inputBg, borderColor: colors.border },
                ]}
                accessibilityLabel="Sıfırla"
              >
                <Ionicons name="refresh-outline" size={20} color={colors.textSecondary} />
              </Pressable>
            )}
          </View>
        </View>
      </RevealView>

      {!focusMode && (
        <RevealView delay={135}>
          <EditorialSectionHeader title="Beden ve güvenlik notları" />
          <View style={[styles.noteCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.noteIcon, { backgroundColor: colors.floTealLight }]}>
              <Ionicons name="body-outline" size={18} color={colors.floTeal} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.noteTitle, { color: colors.text }]}>Rahat duruş</Text>
              <Text style={[styles.noteBody, { color: colors.textSecondary }]}>
                Omuzlarını kulaklarından uzaklaştır, çeneni gevşet ve dilini üst damağa yumuşakça yasla. Nefes zorlanmadan akmalı.
              </Text>
            </View>
          </View>

          <View style={[styles.noteCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.noteIcon, { backgroundColor: colors.accentLight }]}>
              <Ionicons name="shield-checkmark-outline" size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.noteTitle, { color: colors.text }]}>Ne zaman durmalı?</Text>
              <Text style={[styles.noteBody, { color: colors.textSecondary }]}>
                Baş dönmesi, göğüs sıkışması veya nefes darlığı hissedersen egzersizi hemen sonlandırıp normal nefesine dön.
              </Text>
            </View>
          </View>
        </RevealView>
      )}

      <MedicalDisclaimer />
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  focusToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
  },
  focusToggleText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
  },
  heroBanner: {
    height: 146,
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 14,
  },
  heroImg: { width: '100%', height: '100%' },
  heroOverlay: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 14,
    gap: 3,
  },
  heroTopPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    marginBottom: 2,
  },
  heroTopPillText: {
    fontFamily: Fonts.sansBold,
    fontSize: 10.5,
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  heroTitle: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 22,
    color: '#FFFFFF',
  },
  heroSub: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12.5,
    color: 'rgba(255,255,255,0.88)',
  },
  modeGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  modeCard: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 11,
    paddingHorizontal: 9,
    alignItems: 'center',
    gap: 4,
  },
  modeIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  modeLabel: {
    fontFamily: Fonts.sansBold,
    fontSize: 11.8,
    textAlign: 'center',
  },
  modeRhythm: {
    fontFamily: Fonts.sansMedium,
    fontSize: 10.5,
  },
  stageCardWrap: { marginBottom: 18 },
  stageCard: {
    borderRadius: 28,
    borderWidth: 1,
    paddingVertical: 18,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 12,
  },
  cycleHeaderRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cycleHeaderLabel: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12.5,
  },
  cycleSegWrap: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 3,
    gap: 3,
  },
  cycleSegBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9,
  },
  cycleSegText: {
    fontSize: 11.5,
  },
  cueBanner: {
    width: '100%',
    borderRadius: 15,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  cueText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  timelineWrap: {
    width: '100%',
    flexDirection: 'row',
    gap: 6,
  },
  timelineSegment: {
    borderRadius: 13,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 2,
  },
  timelineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginBottom: 1,
  },
  timelineSec: {
    fontFamily: Fonts.sansBold,
    fontSize: 12.5,
  },
  timelineLabel: {
    fontFamily: Fonts.sansMedium,
    fontSize: 10,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginVertical: 2,
  },
  cycleDot: {
    height: 8,
    borderRadius: 4,
  },
  ctaRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 2,
  },
  resetBtn: {
    width: 50,
    height: 50,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noteCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
  },
  noteIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noteTitle: {
    fontSize: 14,
    fontFamily: Fonts.sansBold,
    marginBottom: 3,
  },
  noteBody: {
    fontSize: 12.8,
    fontFamily: Fonts.sansRegular,
    lineHeight: 19,
  },
});
