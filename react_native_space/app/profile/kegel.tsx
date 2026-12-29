import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import { usePregnancyControllerGet } from '@/src/api/generated/api';
import { useAuth } from '@/src/contexts/AuthContext';
import { getWellnessData, setWellnessData } from '@/src/utils/wellnessStorage';
import {
  EditorialPillTabs,
  EditorialScreen,
  EditorialSectionHeader,
  IllustratedBanner,
} from '@/src/components/ScreenShell';
import { PulseRippleButton } from '@/src/components/AnimatedVisuals';
import { PelvicFloorAnatomyVisual } from '@/src/components/PelvicFloorAnatomyVisual';
import { CelebrationBurst, RevealView, triggerHaptic } from '@/src/components/MotionKit';
import { MedicalDisclaimer } from '@/src/components/MedicalDisclaimer';

type ProgramId = 'beginner' | 'standard' | 'endurance';

const PROGRAMS: Record<
  ProgramId,
  { label: string; squeeze: number; relax: number; reps: number; note: string }
> = {
  beginner: {
    label: 'Başlangıç',
    squeeze: 3,
    relax: 5,
    reps: 8,
    note: 'Kasları tanımaya odaklan. Pelvik tabanı nazikçe içeri ve yukarı çek, gevşetirken tamamen bırak.',
  },
  standard: {
    label: 'Günlük',
    squeeze: 5,
    relax: 5,
    reps: 10,
    note: 'Günde iki kısa set yeterlidir. Sıkarken nefesini tutma; ağızdan yavaşça nefes verirken sık.',
  },
  endurance: {
    label: 'Dayanıklılık',
    squeeze: 8,
    relax: 8,
    reps: 12,
    note: 'Yalnızca ağrısız hissettiğinde uygula. Doğum sonrası hekim onayıyla kademeli artır.',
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
  const [previewActive, setPreviewActive] = useState(false);
  const [previewPhase, setPreviewPhase] = useState<'squeeze' | 'relax'>('squeeze');
  const [celebrateKey, setCelebrateKey] = useState(0);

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

  // Interactive anatomy preview loop when user taps "Önizle"
  useEffect(() => {
    if (!previewActive || isActive) return;
    setPreviewPhase('squeeze');
    const id = setInterval(() => {
      setPreviewPhase((p) => (p === 'squeeze' ? 'relax' : 'squeeze'));
    }, 2200);
    return () => clearInterval(id);
  }, [previewActive, isActive]);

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
            setCelebrateKey((k) => k + 1);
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
    setPreviewActive(false);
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

  const visualPhase: 'squeeze' | 'relax' | 'idle' = isActive
    ? phase
    : previewActive
      ? previewPhase
      : 'idle';

  const contextNote = week
    ? week >= 36
      ? `${week}. haftadasın: ağır kasılmalar yerine kısa, kontrollü tekrarlar tercih et; rahatsızlık olursa dur.`
      : week <= 12
        ? 'İlk trimester: yavaş ve ağrısız başla. Kanama veya kasık ağrısı varsa hekimine danış.'
        : `${week}. hafta: pelvik tabanı desteklemek için günde iki kısa set yeterlidir.`
    : 'Pelvik taban kasları mesane, rahim ve bağırsakları alttan bir hamak gibi taşır. Doğru kası görmek ve hissetmek egzersizin en önemli adımıdır.';

  const pulseLabel =
    !isActive && completedReps === 0
      ? 'Başlat'
      : completedReps >= cfg.reps
        ? 'Tamamlandı'
        : phase === 'squeeze'
          ? 'Yukarı çek'
          : 'Tam bırak';

  const pulseSublabel = isActive
    ? `${timerSeconds} sn · ${completedReps}/${cfg.reps}`
    : `${cfg.squeeze} sn sık · ${cfg.relax} sn gevşet`;

  const progress = Math.min(1, completedReps / cfg.reps);

  return (
    <EditorialScreen
      kicker="Pelvik taban rehberi"
      title="Kegel egzersizi"
      subtitle={`Bu hafta ${weekCount} seans tamamlandı`}
    >
      <CelebrationBurst triggerKey={celebrateKey} />

      <RevealView delay={20}>
        <IllustratedBanner
          image={AppImages.artKegelPelvic}
          kicker="Doğru kas, nazik güç"
          title="Pelvik tabanını tanı"
          subtitle="Önce aşağıdaki anatomik haritada hangi kasın yukarı kalktığını izle"
          height={146}
          style={{ marginBottom: 14 }}
        />
      </RevealView>

      {/* Interactive Anatomical Muscle Map — synced live to Squeeze / Relax */}
      <RevealView delay={45}>
        <PelvicFloorAnatomyVisual
          phase={visualPhase}
          isActive={isActive}
          previewActive={previewActive}
          onTogglePreview={() => setPreviewActive((v) => !v)}
        />
      </RevealView>

      {/* Program Tabs */}
      <RevealView delay={70}>
        <EditorialPillTabs items={programTabs} activeKey={program} onChange={handleSelectProgram} />
        <Text style={[styles.hint, { color: colors.textMuted }]}>{cfg.note}</Text>
      </RevealView>

      {/* Active Kegel Trainer Stage */}
      <RevealView delay={95} style={styles.trainerWrap}>
        <View
          style={[
            styles.trainerCard,
            { backgroundColor: colors.cardElevated, borderColor: colors.border },
          ]}
        >
          <View style={styles.phasePillRow}>
            <View
              style={[
                styles.phaseIndicator,
                {
                  backgroundColor:
                    isActive && phase === 'squeeze' ? colors.primary : colors.inputBg,
                },
              ]}
            >
              <Text
                style={[
                  styles.phaseIndicatorText,
                  { color: isActive && phase === 'squeeze' ? '#FFFFFF' : colors.textMuted },
                ]}
              >
                1. Yukarı sık ({cfg.squeeze} sn)
              </Text>
            </View>
            <View
              style={[
                styles.phaseIndicator,
                {
                  backgroundColor:
                    isActive && phase === 'relax' ? colors.floTeal : colors.inputBg,
                },
              ]}
            >
              <Text
                style={[
                  styles.phaseIndicatorText,
                  { color: isActive && phase === 'relax' ? '#FFFFFF' : colors.textMuted },
                ]}
              >
                2. Tam gevşet ({cfg.relax} sn)
              </Text>
            </View>
          </View>

          <PulseRippleButton
            active={isActive}
            color={phase === 'squeeze' ? colors.primary : colors.floTeal}
            icon={isActive ? 'pause-outline' : 'fitness-outline'}
            label={pulseLabel}
            sublabel={pulseSublabel}
            size={182}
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

      {/* Step-by-step How-to Guide */}
      <RevealView delay={130}>
        <EditorialSectionHeader title="Doğru kası 3 adımda nasıl hissedersin?" />
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {[
            {
              step: '1',
              title: 'Kasın yerini fark et',
              desc: 'Öndeki kasık kemiğin ile arkadaki kuyruk sokumun arasında uzanan bir hamak hayal et. İdrar veya gaz akışını nazikçe tutmaya çalışırken yukarı doğru çekilen iç kas budur (ancak egzersizi tuvalette idrar yaparken uygulama).',
            },
            {
              step: '2',
              title: 'Nefes verirken yukarı topla',
              desc: 'Sırtüstü dizlerin bükülü yat veya dik otur. Ağızdan yavaşça nefes verirken bu hamağı içeri ve yukarı doğru nazikçe kaldır.',
            },
            {
              step: '3',
              title: 'Gevşeme evresini atlama',
              desc: 'Sıkma süresi bitince kası tamamen aşağı bırak. Kalçan, karnın ve iç bacakların boyunca hiç gerilmemeli; ellerini karnına koyarak bunu kontrol edebilirsin.',
            },
          ].map((item) => (
            <View key={item.step} style={styles.stepRow}>
              <View style={[styles.stepBadge, { backgroundColor: colors.accentLight }]}>
                <Text style={[styles.stepBadgeText, { color: colors.primary }]}>{item.step}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>{item.title}</Text>
                <Text style={[styles.body, { color: colors.textSecondary }]}>{item.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.infoIcon, { backgroundColor: colors.floTealLight }]}>
            <Ionicons name="heart-outline" size={18} color={colors.floTeal} />
          </View>
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>{contextNote}</Text>
        </View>

        <View
          style={[
            styles.warnCard,
            { backgroundColor: colors.danger + '12', borderColor: colors.danger + '30' },
          ]}
        >
          <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
          <Text style={[styles.body, { color: colors.text, flex: 1 }]}>
            Pelvik ağrı, kanama, idrar yolu enfeksiyonu şüphesi veya pelvik organ sarkması tanın varsa başlamadan önce hekimine veya pelvik taban fizyoterapistine danış.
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
    marginBottom: 10,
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
    fontSize: 12.8,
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
    borderRadius: 26,
    borderWidth: 1,
    paddingVertical: 18,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 10,
  },
  phasePillRow: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
  },
  phaseIndicator: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  phaseIndicatorText: {
    fontFamily: Fonts.sansBold,
    fontSize: 12,
  },
  progressTrackWrap: {
    alignSelf: 'stretch',
    marginTop: 4,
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
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
    gap: 14,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
  },
  stepBadge: {
    width: 28,
    height: 28,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepBadgeText: {
    fontFamily: Fonts.sansBold,
    fontSize: 13,
  },
  cardTitle: {
    fontSize: 14,
    fontFamily: Fonts.sansBold,
    marginBottom: 2,
  },
  body: {
    fontSize: 12.8,
    fontFamily: Fonts.sansRegular,
    lineHeight: 19,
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
