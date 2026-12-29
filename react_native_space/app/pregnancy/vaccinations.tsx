import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import { useAuth } from '@/src/contexts/AuthContext';
import { isMaleUser } from '@/src/utils/gender';
import { getWellnessData, setWellnessData } from '@/src/utils/wellnessStorage';
import { DatePickerModal } from '@/src/components/DatePickerModal';
import { TURKEY_VACCINES, vaccineStatus } from '@/src/data/turkeyVaccines';
import { ageInDays, loadBabyProfile, saveBabyProfile, type BabyProfile } from '@/src/data/babyProfile';
import { localDateKey } from '@/src/utils/dateOnly';
import {
  EditorialPillTabs,
  EditorialScreen,
  IllustratedBanner,
} from '@/src/components/ScreenShell';
import { RevealView, triggerHaptic } from '@/src/components/MotionKit';

const FEATURE_KEY = 'baby_vaccines_done_ids';

export default function VaccinationsScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const male = isMaleUser(user);

  const [profile, setProfile] = useState<BabyProfile>({ birthDate: null, sex: 'unknown' });
  const [doneIds, setDoneIds] = useState<string[]>([]);
  const [filter, setFilter] = useState<'all' | 'due' | 'done'>('all');
  const [showPicker, setShowPicker] = useState(false);

  useEffect(() => {
    if (male) router.replace('/tabs/home');
  }, [male, router]);

  useEffect(() => {
    let active = true;
    loadBabyProfile(user?.id).then((p) => {
      if (active) setProfile(p);
    });
    getWellnessData<string[]>(FEATURE_KEY, user?.id).then((raw) => {
      if (active && Array.isArray(raw)) setDoneIds(raw);
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

  const days = ageInDays(profile.birthDate);

  const persistDone = (ids: string[]) => {
    setDoneIds(ids);
    void setWellnessData(FEATURE_KEY, ids, user?.id);
  };

  const toggle = (id: string) => {
    triggerHaptic('selection');
    persistDone(doneIds.includes(id) ? doneIds.filter((x) => x !== id) : [...doneIds, id]);
  };

  const onPickBirth = async (date: Date) => {
    const next = { ...profile, birthDate: localDateKey(date) };
    setProfile(next);
    await saveBabyProfile(next, user?.id);
    setShowPicker(false);
  };

  const completedCount = TURKEY_VACCINES.filter((v) => doneIds.includes(v.id)).length;
  const percent = Math.round((completedCount / TURKEY_VACCINES.length) * 100);

  const filtered = useMemo(() => {
    return TURKEY_VACCINES.filter((v) => {
      const done = doneIds.includes(v.id);
      if (filter === 'done') return done;
      if (filter === 'due') return !done && (days == null || vaccineStatus(v, days) !== 'later');
      return true;
    });
  }, [filter, doneIds, days]);

  if (male) return null;

  return (
    <EditorialScreen
      kicker="T.C. Sağlık Bakanlığı şeması"
      title="Aşı takvimi"
      subtitle="Bebeğinizin doğum tarihine göre gün gün takip"
    >
      <IllustratedBanner
        image={AppImages.onboardPregnancy}
        kicker="Koruma takibi"
        title={`${completedCount} / ${TURKEY_VACCINES.length} doz tamamlandı`}
        subtitle="Aşıları işaretleyerek kendi kaydınızı tutun"
        height={138}
      />

      <RevealView delay={25}>
        <Pressable
          style={[styles.birthCard, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={() => {
            triggerHaptic('selection');
            setShowPicker(true);
          }}
        >
          <View style={[styles.birthIcon, { backgroundColor: colors.floTealLight }]}>
            <Ionicons name="calendar-outline" size={20} color={colors.floTeal} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.birthLabel, { color: colors.textMuted }]}>Bebeğin doğum tarihi</Text>
            <Text style={[styles.birthValue, { color: colors.text }]}>
              {profile.birthDate
                ? `${new Date(profile.birthDate + 'T00:00:00').toLocaleDateString('tr-TR')} · ${days} günlük`
                : 'Tarih seçerek gün sayımını başlatın'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={17} color={colors.textMuted} />
        </Pressable>
      </RevealView>

      <View style={[styles.progressCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.progTop}>
          <Text style={[styles.progTitle, { color: colors.text }]}>İlerleme</Text>
          <Text style={[styles.progPercent, { color: colors.floTeal }]}>%{percent}</Text>
        </View>
        <View style={[styles.barTrack, { backgroundColor: colors.inputBg }]}>
          <View style={[styles.barFill, { width: `${percent}%` as any, backgroundColor: colors.floTeal }]} />
        </View>
      </View>

      <EditorialPillTabs
        items={[
          { key: 'all', label: 'Tümü' },
          { key: 'due', label: 'Sıradaki' },
          { key: 'done', label: 'Yapıldı' },
        ]}
        activeKey={filter}
        onChange={setFilter}
      />

      <Text style={[styles.disclaimer, { color: colors.textMuted }]}>
        Bilgilendirme amaçlıdır. Kaçırılan veya geciken dozlar için aile hekiminizin belirlediği şema geçerlidir.
      </Text>

      <View style={{ gap: 10 }}>
        {filtered.map((item) => {
          const done = doneIds.includes(item.id);
          const st = vaccineStatus(item, days);
          const badgeColor = done
            ? colors.floTeal
            : st === 'due'
              ? colors.primary
              : st === 'passed'
                ? '#A86A22'
                : colors.textMuted;

          return (
            <Pressable
              key={item.id}
              style={[
                styles.vaccineCard,
                { backgroundColor: colors.card, borderColor: colors.border },
                done && { opacity: 0.78 },
              ]}
              onPress={() => toggle(item.id)}
              onLongPress={() => Alert.alert(item.name, item.notes)}
            >
              <View style={styles.cardHeader}>
                <View style={[styles.monthBadge, { backgroundColor: badgeColor + '18' }]}>
                  <Text style={[styles.monthText, { color: badgeColor }]}>{item.ageLabel}</Text>
                </View>
                <Ionicons
                  name={done ? 'checkmark-circle' : 'ellipse-outline'}
                  size={23}
                  color={done ? colors.floTeal : colors.textMuted}
                />
              </View>
              <Text style={[styles.vaccineName, { color: colors.text }]}>
                {item.name} · {item.doseLabel}
              </Text>
              <Text style={[styles.ageDetail, { color: colors.floTeal }]}>{item.ageDetail}</Text>
              <Text style={[styles.protectsText, { color: colors.primary }]}>
                Koruduğu: {item.protectsAgainst}
              </Text>
              <Text style={[styles.vaccineDesc, { color: colors.textSecondary }]}>{item.how}</Text>
              <Text style={[styles.site, { color: colors.textMuted }]}>
                Uygulama yeri: {item.site}
                {item.optional ? ' · Hekim kararı' : ''}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {showPicker && (
        <DatePickerModal
          visible={showPicker}
          onClose={() => setShowPicker(false)}
          onSelect={onPickBirth}
          selectedDate={profile.birthDate ? new Date(profile.birthDate + 'T00:00:00') : new Date()}
          maxDate={new Date()}
          accentColor={colors.floTeal}
        />
      )}
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  birthCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 12,
  },
  birthIcon: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  birthLabel: { fontFamily: Fonts.sansMedium, fontSize: 11.5 },
  birthValue: { fontFamily: Fonts.sansBold, fontSize: 13.5, marginTop: 2 },
  progressCard: { padding: 15, borderRadius: 18, borderWidth: 1, marginBottom: 14 },
  progTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  progTitle: { fontFamily: Fonts.sansSemiBold, fontSize: 13.5 },
  progPercent: { fontFamily: Fonts.serifSemiBold, fontSize: 20 },
  barTrack: { height: 7, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 },
  disclaimer: { fontFamily: Fonts.sansRegular, fontSize: 12, lineHeight: 17, marginBottom: 12 },
  vaccineCard: { padding: 15, borderRadius: 18, borderWidth: 1 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 },
  monthBadge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 9, maxWidth: '85%' },
  monthText: { fontFamily: Fonts.sansBold, fontSize: 11 },
  vaccineName: { fontFamily: Fonts.serifSemiBold, fontSize: 16.5, marginBottom: 3 },
  ageDetail: { fontFamily: Fonts.sansSemiBold, fontSize: 12, marginBottom: 3 },
  protectsText: { fontFamily: Fonts.sansSemiBold, fontSize: 12, marginBottom: 4 },
  vaccineDesc: { fontFamily: Fonts.sansRegular, fontSize: 13, lineHeight: 18 },
  site: { fontFamily: Fonts.sansMedium, fontSize: 11.5, marginTop: 6 },
});
