import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { usePregnancyControllerGet } from '@/src/api/generated/api';
import { useAuth } from '@/src/contexts/AuthContext';
import { getWellnessData, setWellnessData } from '@/src/utils/wellnessStorage';
import { EditorialPillTabs, EditorialScreen, EditorialSectionHeader } from '@/src/components/ScreenShell';
import { PulseRippleButton } from '@/src/components/AnimatedVisuals';
import { RevealView, triggerHaptic } from '@/src/components/MotionKit';
import { MedicalDisclaimer } from '@/src/components/MedicalDisclaimer';

type ProgramId = 'beginner' | 'standard' | 'endurance';

const PROGRAMS: Record<ProgramId, { label: string; squeeze: number; relax: number; reps: number; note: string }> = {
  beginner: {
    label: 'Başlangıç',
    squeeze: 3,
    relax: 5,
    reps: 8,
    note: 'Kasları tanımaya odaklanın. İdrarı keserek değil, nazikçe yukarı doğru çekerek çalışın.',
  },
  standard: {
    label: 'Günlük',
    squeeze: 5,
    relax: 5,
    reps: 10,
    note: 'Günde iki kısa set yeterlidir. Sıkarken nefesinizi tutmayın, yumuşakça verin.',
  },
  endurance: {
    label: 'Dayanıklılık',
    squeeze: 8,
    relax: 8,
    reps: 12,
    note: 'Yalnızca ağrısız hissettiğinizde uygulayın. Doğum sonrası hekim onayıyla artırın.',
  },
};

const FEATURE_KEY = 'kegel_sessions';

export default function KegelTrainerScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { data: pregnancy } = usePregnancyControllerGet({
    query: {
      retry: false,
      enabled: user?.gender !== 'MALE',
    },
  });
  const week = (pregnancy as { currentWeek?: number } | undefined)?.currentWeek;

  const [program, setProgram] = useState<ProgramId>('beginner');
  const cfg = PROGRAMS[program];
  const [isActive, setIsActive] = useState(false);
  const [phase, setPhase] = useState<'squeeze' | 'relax'>('squeeze');
  const [timerSeconds, setTimerSeconds] = useState(cfg.squeeze);
  const [completedReps, setCompletedReps] = useState(0);
  const [weekCount, setWeekCount] = useState(0);

  useEffect(() => {
    let active = true;
    getWellnessData<string[]>(FEATURE_KEY, user?.id).then((raw) => {
      if (!active || !Array.isArray(raw)) return;
      const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
      setWeekCount(raw.filter((d) => new Date(d).getTime() >= weekAgo).length);
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

  useEffect(() => {
    if (!isActive) {
      setTimerSeconds(phase === 'squeeze' ? cfg.squeeze : cfg.relax);
    }
  }, [program, cfg.squeeze, cfg.relax, isActive, phase]);

  useEffect(() => {
    if (!isActive) return;
    const interval = setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev > 1) return prev - 1;
        if (phase === 'squeeze') {
          setPhase('relax');
          triggerHaptic('light');
          return cfg.relax;
        }
        setPhase('squeeze');
        triggerHaptic('light');
        setCompletedReps((r) => {
          const next = r + 1;
          if (next >= cfg.reps) {
            setIsActive(false);
            triggerHaptic('success');
            const stamp = new Date().toISOString();
            getWellnessData<string[]>(FEATURE_KEY, user?.id).then((raw) => {
              const dates: string[] = Array.isArray(raw) ? [...raw] : [];
              dates.push(stamp);
              const sliced = dates.slice(-60);
              void setWellnessData(FEATURE_KEY, sliced, user?.id);
              const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
              setWeekCount(sliced.filter((d) => new Date(d).getTime() >= weekAgo).length);
            });
          }
          return next;
        });
        return cfg.squeeze;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isActive, phase, cfg, user?.id]);

  const handleSelectProgram = (id: ProgramId) => {
    if (isActive) return;
    setProgram(id);
    setCompletedReps(0);
    setPhase('squeeze');
    setTimerSeconds(PROGRAMS[id].squeeze);
  };

  const handleStartStop = () => {
    if (completedReps >= cfg.reps) {
      setCompletedReps(0);
      setPhase('squeeze');
      setTimerSeconds(cfg.squeeze);
    }
    setIsActive((prev) => !prev);
  };

  const programTabs = useMemo(
    () => (Object.keys(PROGRAMS) as ProgramId[]).map((id) => ({ key: id, label: PROGRAMS[id].label })),
    [],
  );

  const contextNote = week
    ? week >= 36
      ? `${week}. haftadasınız. Ağır kasılmalar yerine kısa, kontrollü tekrarlar tercih edin; rahatsızlık olursa bırakın.`
      : week <= 12
        ? 'İlk trimester: yavaş başlayın. Kanama veya kasık ağrısı varsa egzersize ara verip hekiminize danışın.'
        : `${week}. hafta: pelvik tabanı korumak için günde iki kısa set yeterlidir.`
    : 'Düzenli Kegel egzersizi, pelvik taban farkındalığını artırır ve idrar kaçırma riskini azaltmaya destek olur.';

  const pulseLabel = !isActive && completedReps === 0
    ? 'Başlat'
    : completedReps >= cfg.reps
      ? 'Tamamlandı'
      : phase === 'squeeze'
        ? 'Nazikçe sık'
        : 'Gevşet';

  const pulseSublabel = isActive
    ? `${timerSeconds} sn · ${completedReps}/${cfg.reps}`
    : `${cfg.squeeze} sn sık · ${cfg.relax} sn bırak`;

  const progress = Math.min(1, completedReps / cfg.reps);

  return (
    <EditorialScreen
      kicker="Pelvik taban"
      title="Kegel egzersizi"
      subtitle={`Bu hafta ${weekCount} seans tamamlandı`}
    >
      <RevealView delay={30}>
        <View style={[styles.infoCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
          <View style={[styles.infoIcon, { backgroundColor: colors.floTeal + '1A' }]}>
            <Ionicons name="body-outline" size={18} color={colors.floTeal} />
          </View>
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>{contextNote}</Text>
        </View>
      </RevealView>

      <RevealView delay={60}>
        <EditorialPillTabs items={programTabs} activeKey={program} onChange={handleSelectProgram} />
        <Text style={[styles.hint, { color: colors.textMuted }]}>{cfg.note}</Text>
      </RevealView>

      <RevealView delay={100} style={styles.trainerWrap}>
        <View style={[styles.trainerCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
          <PulseRippleButton
            active={isActive}
            color={phase === 'squeeze' ? colors.primary : colors.floTeal}
            icon={isActive ? 'pause-outline' : 'fitness-outline'}
            label={pulseLabel}
            sublabel={pulseSublabel}
            size={188}
            onPress={handleStartStop}
          />

          <View style={styles.progressTrackWrap}>
            <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${Math.round(progress * 100)}%`,
                    backgroundColor: phase === 'squeeze' ? colors.primary : colors.floTeal,
                  },
                ]}
              />
            </View>
            <Text style={[styles.repText, { color: colors.text }]}>
              Tekrar {completedReps} / {cfg.reps}
            </Text>
          </View>
        </View>
      </RevealView>

      <RevealView delay={140}>
        <EditorialSectionHeader title="Uygulama rehberi" />
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Doğru kası nasıl bulursunuz?</Text>
          <Text style={[styles.body, { color: colors.textSecondary }]}>
            İdrar akışını yavaşlatan kasları düşünün ancak tuvalette egzersiz yapmayın. Pelvik tabanı nazikçe içeri ve yukarı çekin; kalça, karın ve uyluklar rahat kalsın.
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Ne işe yarar?</Text>
          {[
            'Gebelikte pelvik tabanı destekler; doğum sonrası idrar kaçırmayı azaltmaya yardımcı olabilir.',
            'Sarkma riskini tek başına ortadan kaldırmaz; ağır kaldırmama ve kabızlığı önleme de önemlidir.',
            'Sürekli ve aşırı sıkmak bazı kişilerde ağrıyı artırabilir; gevşeme evresi de sıkma kadar değerlidir.',
          ].map((item) => (
            <View key={item} style={styles.bulletRow}>
              <Ionicons name="checkmark-circle-outline" size={16} color={colors.floTeal} />
              <Text style={[styles.body, { color: colors.textSecondary, flex: 1 }]}>{item}</Text>
            </View>
          ))}
        </View>

        <View style={[styles.warnCard, { backgroundColor: colors.danger + '12', borderColor: colors.danger + '30' }]}>
          <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
          <Text style={[styles.body, { color: colors.text, flex: 1 }]}>
            Ağrı, kanama, idrar yolu enfeksiyonu şüphesi veya pelvik organ sarkması tanınız varsa başlamadan önce hekiminize danışın.
          </Text>
        </View>
      </RevealView>

      <MedicalDisclaimer />
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 14,
  },
  infoIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    fontFamily: Fonts.sansRegular,
    lineHeight: 19,
  },
  hint: {
    fontSize: 12.5,
    fontFamily: Fonts.sansRegular,
    lineHeight: 18,
    marginTop: 8,
    marginBottom: 14,
  },
  trainerWrap: {
    marginBottom: 18,
  },
  trainerCard: {
    borderRadius: 24,
    borderWidth: 1,
    paddingVertical: 18,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  progressTrackWrap: {
    alignSelf: 'stretch',
    marginTop: 6,
    gap: 8,
    alignItems: 'center',
  },
  progressTrack: {
    width: '100%',
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  repText: {
    fontSize: 14,
    fontFamily: Fonts.sansSemiBold,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 15,
    marginBottom: 10,
    gap: 8,
  },
  cardTitle: {
    fontSize: 14.5,
    fontFamily: Fonts.sansBold,
  },
  body: {
    fontSize: 13,
    fontFamily: Fonts.sansRegular,
    lineHeight: 19,
  },
  bulletRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
  },
  warnCard: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 2,
  },
});
