import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { usePregnancyControllerGet } from '@/src/api/generated/api';
import { useAuth } from '@/src/contexts/AuthContext';
import { EditorialPillTabs, EditorialScreen, EditorialSectionHeader } from '@/src/components/ScreenShell';
import { BreathingLotusVisual } from '@/src/components/AnimatedVisuals';
import { RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';
import { MedicalDisclaimer } from '@/src/components/MedicalDisclaimer';

type Mode = '478' | 'box' | 'labor';
type BreathPhase = 'inhale' | 'hold' | 'exhale' | 'idle';

const MODES: Record<
  Mode,
  {
    label: string;
    steps: { key: string; phase: Exclude<BreathPhase, 'idle'>; title: string; seconds: number }[];
    cycles: number;
    about: string;
  }
> = {
  '478': {
    label: '4-7-8 Uyku',
    cycles: 4,
    about: 'Yatışta zihni yavaşlatmak için. Baş dönmesi olursa oturun ve doğal nefesinize dönün.',
    steps: [
      { key: 'inhale', phase: 'inhale', title: 'Burundan al', seconds: 4 },
      { key: 'hold', phase: 'hold', title: 'Nazikçe tut', seconds: 7 },
      { key: 'exhale', phase: 'exhale', title: 'Ağızdan bırak', seconds: 8 },
    ],
  },
  box: {
    label: 'Kutu nefesi',
    cycles: 6,
    about: 'Kaygı veya bekleyişte dört eşit süre. Gebelikte tutma süresini zorlamadan 3-3-3-3 uygulayabilirsiniz.',
    steps: [
      { key: 'in', phase: 'inhale', title: 'Al', seconds: 4 },
      { key: 'hold1', phase: 'hold', title: 'Tut', seconds: 4 },
      { key: 'out', phase: 'exhale', title: 'Ver', seconds: 4 },
      { key: 'hold2', phase: 'hold', title: 'Boş bekle', seconds: 4 },
    ],
  },
  labor: {
    label: 'Travay ritmi',
    cycles: 8,
    about: 'Kasılma yükselirken yavaşça alın, zirvede üfler gibi uzun verin. Nefes tutmak gerginliği artırır.',
    steps: [
      { key: 'in', phase: 'inhale', title: 'Yavaş al', seconds: 4 },
      { key: 'out', phase: 'exhale', title: 'Uzun ver', seconds: 6 },
    ],
  },
};

export default function BreathingExerciseScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { data: pregnancy } = usePregnancyControllerGet({
    query: { retry: false, enabled: user?.gender !== 'MALE' },
  });
  const week = (pregnancy as { currentWeek?: number } | undefined)?.currentWeek;

  const [mode, setMode] = useState<Mode>('478');
  const cfg = MODES[mode];
  const [isActive, setIsActive] = useState(false);
  const [step, setStep] = useState(0);
  const [timerSeconds, setTimerSeconds] = useState(cfg.steps[0].seconds);
  const [completedCycles, setCompletedCycles] = useState(0);

  useEffect(() => {
    setIsActive(false);
    setStep(0);
    setTimerSeconds(MODES[mode].steps[0].seconds);
    setCompletedCycles(0);
  }, [mode]);

  useEffect(() => {
    if (!isActive) return;
    const interval = setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev > 1) return prev - 1;
        const nextStep = (step + 1) % cfg.steps.length;
        if (nextStep === 0) {
          setCompletedCycles((c) => {
            const next = c + 1;
            if (next >= cfg.cycles) {
              setIsActive(false);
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
  }, [isActive, step, cfg]);

  const current = cfg.steps[step];
  const lotusPhase: BreathPhase = !isActive
    ? 'idle'
    : current.key === 'inhale' || current.key === 'in'
      ? 'inhale'
      : current.key === 'exhale' || current.key === 'out'
        ? 'exhale'
        : 'hold';

  const pregNote = week
    ? `${week}. hafta: uzun süre sırtüstü kalmadan, yan yatarak veya oturarak eşlik edin.`
    : 'Rahat bir oturuş seçin; baş dönmesi olursa doğal nefesinize dönün.';

  const modeTabs = useMemo(
    () => (Object.keys(MODES) as Mode[]).map((id) => ({ key: id, label: MODES[id].label })),
    [],
  );

  const handleToggle = () => {
    triggerHaptic('medium');
    if (!isActive) {
      if (completedCycles >= cfg.cycles) {
        setCompletedCycles(0);
      }
      setStep(0);
      setTimerSeconds(cfg.steps[0].seconds);
    }
    setIsActive((prev) => !prev);
  };

  return (
    <EditorialScreen kicker="Nefes & dinginlik" title="Nefes seansı" subtitle={pregNote}>
      <RevealView delay={30}>
        <EditorialPillTabs items={modeTabs} activeKey={mode} onChange={setMode} />
        <Text style={[styles.about, { color: colors.textSecondary }]}>{cfg.about}</Text>
      </RevealView>

      <RevealView delay={80} style={styles.stageCardWrap}>
        <View style={[styles.stageCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
          <BreathingLotusVisual
            phase={lotusPhase}
            durationMs={current.seconds * 1000}
            label={isActive ? current.title : 'Hazır'}
            countdown={isActive ? timerSeconds : null}
          />

          <View style={styles.stepStrip}>
            {cfg.steps.map((s, idx) => {
              const active = isActive && idx === step;
              return (
                <View
                  key={s.key}
                  style={[
                    styles.stepBadge,
                    {
                      backgroundColor: active ? colors.primary + '1C' : colors.background,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.stepSec, { color: active ? colors.primary : colors.text }]}>{s.seconds} sn</Text>
                  <Text style={[styles.stepName, { color: colors.textMuted }]}>{s.title}</Text>
                </View>
              );
            })}
          </View>

          <Text style={[styles.cycleCount, { color: colors.text }]}>
            Döngü {Math.min(completedCycles, cfg.cycles)} / {cfg.cycles}
          </Text>

          <SpringButton
            title={isActive ? 'Duraklat' : completedCycles >= cfg.cycles ? 'Yeniden başlat' : 'Seansı başlat'}
            icon={isActive ? 'pause-outline' : 'play-outline'}
            variant={isActive ? 'secondary' : 'primary'}
            onPress={handleToggle}
            style={styles.cta}
          />
        </View>
      </RevealView>

      <RevealView delay={140}>
        <EditorialSectionHeader title="Küçük notlar" />
        <View style={[styles.noteCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.noteTitle, { color: colors.text }]}>Beden duruşu</Text>
          <Text style={[styles.noteBody, { color: colors.textSecondary }]}>
            Omuzlar düşük, çene gevşek kalsın. Burundan sessizce alıp ağızdan uzun bırakın. Çok hızlı nefes almak baş dönmesi yapabilir; ritmi sakin tutun.
          </Text>
        </View>
        <View style={[styles.noteCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.noteTitle, { color: colors.text }]}>Ne zaman durmalı?</Text>
          <Text style={[styles.noteBody, { color: colors.textSecondary }]}>
            Göğüs ağrısı, nefes darlığı, baygınlık hissi veya astım atağı şüphesinde egzersizi sonlandırın.
          </Text>
        </View>
      </RevealView>

      <MedicalDisclaimer />
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  about: {
    fontSize: 13.5,
    fontFamily: Fonts.sansRegular,
    lineHeight: 20,
    marginTop: 10,
    marginBottom: 14,
  },
  stageCardWrap: {
    marginBottom: 18,
  },
  stageCard: {
    borderRadius: 24,
    borderWidth: 1,
    paddingVertical: 22,
    paddingHorizontal: 18,
    alignItems: 'center',
  },
  stepStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 14,
  },
  stepBadge: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    minWidth: 74,
  },
  stepSec: {
    fontSize: 13,
    fontFamily: Fonts.sansBold,
  },
  stepName: {
    fontSize: 11,
    fontFamily: Fonts.sansMedium,
    marginTop: 2,
  },
  cycleCount: {
    fontSize: 14,
    fontFamily: Fonts.sansSemiBold,
    marginTop: 16,
    marginBottom: 14,
  },
  cta: {
    alignSelf: 'stretch',
  },
  noteCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 15,
    marginBottom: 10,
  },
  noteTitle: {
    fontSize: 14,
    fontFamily: Fonts.sansBold,
    marginBottom: 4,
  },
  noteBody: {
    fontSize: 13,
    fontFamily: Fonts.sansRegular,
    lineHeight: 19,
  },
});
