import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import {
  usePregnancyControllerGet,
  usePregnancyControllerGetWeekContent,
} from '@/src/api/generated/api';
import { DatePickerModal } from '@/src/components/DatePickerModal';
import { MedicalDisclaimer } from '@/src/components/MedicalDisclaimer';
import { customFetch } from '@/src/api/customFetch';
import { localDateKey } from '@/src/utils/dateOnly';
import { useAuth } from '@/src/contexts/AuthContext';
import { isMaleUser } from '@/src/utils/gender';
import {
  EditorialEmptyState,
  EditorialScreen,
  EditorialSectionHeader,
  IllustratedBanner,
} from '@/src/components/ScreenShell';
import { RevealView, SpringCard, triggerHaptic } from '@/src/components/MotionKit';

export default function PregnancyScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const male = isMaleUser(user);

  const { data: preg, isLoading, isError, refetch } = usePregnancyControllerGet({
    query: { retry: false, enabled: !male },
  });
  const currentWeek = preg?.currentWeek ?? 1;
  const { data: weekContent } = usePregnancyControllerGetWeekContent(currentWeek, {
    query: { enabled: !male && !!preg },
  });

  const [refreshing, setRefreshing] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [babyGender, setBabyGender] = useState<'girl' | 'boy' | 'unisex'>('unisex');

  useEffect(() => {
    if (male) {
      Alert.alert('Erişim kısıtlandı', 'Gebelik takibi erkek kullanıcılar için geçerli değildir.');
      router.replace('/tabs/home');
    }
  }, [male, router]);

  useEffect(() => {
    AsyncStorage.getItem('baby_gender_theme').then((g) => {
      if (g === 'girl' || g === 'boy' || g === 'unisex') setBabyGender(g);
    });
  }, []);

  const handleSetGender = async (gender: 'girl' | 'boy' | 'unisex') => {
    triggerHaptic('selection');
    setBabyGender(gender);
    await AsyncStorage.setItem('baby_gender_theme', gender);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const handleUpdateLmp = async (newDate: Date) => {
    try {
      const lmpStr = localDateKey(newDate);
      await customFetch('/api/pregnancy', {
        method: 'PUT',
        body: JSON.stringify({ lastMenstrualPeriod: lmpStr }),
      });
      await queryClient.invalidateQueries({ queryKey: ['/api/pregnancy'] });
      await queryClient.invalidateQueries({ queryKey: ['/api/dashboard'] });
      await refetch();
      triggerHaptic('success');
      Alert.alert('Güncellendi', 'Son adet tarihi ve gebelik haftanız yenilendi.');
    } catch {
      Alert.alert('Hata', 'Tarih güncellenemedi.');
    }
  };

  const handleEndPregnancy = () => {
    Alert.alert(
      'Gebelik takibini bitir',
      'Gebelik takibini sonlandırıp regl döngüsü moduna geçmek istediğinize emin misiniz? Dilediğiniz zaman tekrar başlatabilirsiniz.',
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Döngü moduna dön',
          style: 'destructive',
          onPress: async () => {
            try {
              await customFetch('/api/pregnancy', { method: 'DELETE' });
              await customFetch('/api/settings/modules', {
                method: 'PATCH',
                body: JSON.stringify({ activeModules: ['period'] }),
              });
              await queryClient.invalidateQueries({ queryKey: ['/api/pregnancy'] });
              await queryClient.invalidateQueries({ queryKey: ['/api/settings'] });
              await queryClient.invalidateQueries({ queryKey: ['/api/dashboard'] });
              await queryClient.invalidateQueries({ queryKey: ['/api/assistant/daily-insight'] });
              await AsyncStorage.setItem('active_home_module', 'period');
              router.replace('/tabs/home');
            } catch {
              Alert.alert('Hata', 'İşlem tamamlanamadı. Bağlantınızı kontrol edin.');
            }
          },
        },
      ],
    );
  };

  const toneColor =
    babyGender === 'girl' ? colors.primary : babyGender === 'boy' ? '#4C7A9B' : colors.floTeal;

  if (isLoading) {
    return (
      <EditorialScreen kicker="Bebeğiniz" title="Gebelik takibi">
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 48 }} />
      </EditorialScreen>
    );
  }

  if (isError && !preg) {
    return (
      <EditorialScreen kicker="Bebeğiniz" title="Gebelik takibi">
        <EditorialEmptyState
          icon="cloud-offline-outline"
          title="Veriler alınamadı"
          message="Bağlantınızı kontrol edip tekrar deneyin."
          actionLabel="Tekrar dene"
          onAction={() => refetch()}
        />
      </EditorialScreen>
    );
  }

  if (!preg) {
    return (
      <EditorialScreen kicker="Bebeğiniz" title="Gebelik takibi">
        <IllustratedBanner
          image={AppImages.onboardPregnancy}
          kicker="Başlangıç"
          title="Hafta hafta gebelik günlüğü"
          subtitle="Tahmini doğum tarihinizi girerek tüm araçları açabilirsiniz"
          height={168}
        />
        <EditorialEmptyState
          icon="flower-outline"
          title="Henüz takip başlatılmadı"
          message="Son adet tarihinizi veya ultrason bilginizi girerek hafta hafta gelişimi izlemeye başlayın."
          actionLabel="Doğum tarihi hesapla"
          onAction={() => router.push('/pregnancy/due-date')}
        />
      </EditorialScreen>
    );
  }

  const lmpDate = preg.lastMenstrualPeriod ? new Date(preg.lastMenstrualPeriod) : new Date();
  const babyName = (preg as any)?.babyName;

  const coreTools = [
    { title: 'Haftalar', sub: '1-40 gelişim', icon: 'calendar-outline' as const, route: '/pregnancy/weeks' },
    { title: 'Tekme sayacı', sub: '10 hareket kaydı', icon: 'footsteps-outline' as const, route: '/pregnancy/kick-counter' },
    { title: 'Kasılma sayacı', sub: '5-1-1 takibi', icon: 'timer-outline' as const, route: '/pregnancy/contraction-timer' },
    { title: 'Doğum çantası', sub: 'Hazırlık listesi', icon: 'briefcase-outline' as const, route: '/pregnancy/hospital-bag' },
    { title: 'Kilo takibi', sub: 'Haftalık seyir', icon: 'scale-outline' as const, route: '/pregnancy/weight-tracker' },
    { title: 'İsim rehberi', sub: 'Anlam ve köken', icon: 'book-outline' as const, route: '/pregnancy/baby-names' },
  ];

  const careTools = [
    { title: 'Doğum tarihi', sub: 'SAT / ultrason', icon: 'hourglass-outline' as const, route: '/pregnancy/due-date' },
    { title: 'Beslenme', sub: 'Güvenli gıdalar', icon: 'restaurant-outline' as const, route: '/pregnancy/food-safety' },
    { title: 'Emzirme', sub: 'Zamanlayıcı', icon: 'time-outline' as const, route: '/pregnancy/feeding-timer' },
    { title: 'Uyku sesleri', sub: 'Ninni ve doğa', icon: 'moon-outline' as const, route: '/pregnancy/sleep-sounds' },
    { title: 'Aşı takvimi', sub: 'Bebek aşıları', icon: 'medkit-outline' as const, route: '/pregnancy/vaccinations' },
    { title: 'Persentil', sub: 'Büyüme eğrisi', icon: 'stats-chart-outline' as const, route: '/pregnancy/percentile' },
    { title: 'Lohusalık', sub: 'Bakım notları', icon: 'heart-outline' as const, route: '/pregnancy/postpartum' },
  ];

  return (
    <EditorialScreen
      kicker={`${preg.trimester ?? 1}. trimester`}
      title="Gebelik takibi"
      subtitle={`${preg.currentWeek}. hafta · ${preg.currentDay}. gün`}
      refreshing={refreshing}
      onRefresh={onRefresh}
      rightAction={
        <Pressable
          onPress={() => {
            triggerHaptic('selection');
            setShowDatePicker(true);
          }}
          style={[styles.iconBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <Ionicons name="calendar-outline" size={19} color={toneColor} />
        </Pressable>
      }
    >
      {/* Painted Week Hero Banner */}
      <IllustratedBanner
        image={AppImages.onboardPregnancy}
        kicker={babyName ? `${babyName} için geri sayım` : 'Güncel hafta'}
        title={`${preg.currentWeek}. hafta — ${preg.daysRemaining ?? 0} gün kaldı`}
        subtitle={`Tahmini doğum: ${
          preg.dueDate
            ? new Date(preg.dueDate).toLocaleDateString('tr-TR', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })
            : '—'
        }`}
        height={176}
      />

      {/* Progress & Baby Tone Selector */}
      <RevealView delay={40}>
        <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.progressTrack, { backgroundColor: colors.inputBg }]}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.min(100, Math.max(0, Math.round(Number(preg.progressPercent) || 0)))}%` as any,
                  backgroundColor: toneColor,
                },
              ]}
            />
          </View>
          <View style={styles.progressMeta}>
            <Text style={[styles.metaText, { color: colors.textMuted }]}>
              SAT: {lmpDate.toLocaleDateString('tr-TR')}
            </Text>
            <Pressable onPress={() => setShowDatePicker(true)} hitSlop={6}>
              <Text style={[styles.metaAction, { color: toneColor }]}>Tarihi düzenle</Text>
            </Pressable>
          </View>

          <View style={[styles.toneRow, { borderTopColor: colors.border }]}>
            {[
              { key: 'girl' as const, label: 'Kız' },
              { key: 'boy' as const, label: 'Erkek' },
              { key: 'unisex' as const, label: 'Sürpriz' },
            ].map((g) => {
              const active = babyGender === g.key;
              return (
                <Pressable
                  key={g.key}
                  onPress={() => handleSetGender(g.key)}
                  style={[
                    styles.tonePill,
                    {
                      backgroundColor: active ? toneColor : colors.inputBg,
                      borderColor: active ? toneColor : colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.toneText, { color: active ? '#FFFFFF' : colors.textSecondary }]}>
                    {g.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </RevealView>

      {/* Core Pregnancy Tools (6) */}
      <EditorialSectionHeader title="Gebelik araçları" />
      <View style={styles.grid2}>
        {coreTools.map((tool, idx) => (
          <SpringCard
            key={tool.route}
            delay={40 + idx * 25}
            style={[styles.toolCard, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => router.push(tool.route as any)}
          >
            <View style={[styles.toolIconBox, { backgroundColor: colors.accentLight }]}>
              <Ionicons name={tool.icon} size={20} color={toneColor} />
            </View>
            <Text style={[styles.toolTitle, { color: colors.text }]} numberOfLines={1}>
              {tool.title}
            </Text>
            <Text style={[styles.toolSub, { color: colors.textMuted }]} numberOfLines={1}>
              {tool.sub}
            </Text>
          </SpringCard>
        ))}
      </View>

      {/* Letter from Baby */}
      <RevealView delay={120}>
        <View style={[styles.letterCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Image source={AppImages.artMindfulCalm} style={styles.letterImg} resizeMode="cover" />
          <View style={styles.letterBody}>
            <Text style={[styles.letterKicker, { color: toneColor }]}>
              {currentWeek}. hafta notu
            </Text>
            <Text style={[styles.letterTitle, { color: colors.text }]}>
              Bebekten anneye mektup
            </Text>
            <Text style={[styles.letterText, { color: colors.textSecondary }]}>
              {(weekContent as any)?.letterFromBaby ??
                `Anneciğim, ${currentWeek}. haftamdayım. Her geçen gün büyüyorum ve sesini duymak bana iyi geliyor.`}
            </Text>
          </View>
        </View>
      </RevealView>

      {/* Care & Postpartum Tools (7) — brings ALL 13 routes into view */}
      <EditorialSectionHeader title="Bakım ve sonrası" />
      <View style={styles.careList}>
        {careTools.map((tool, idx) => (
          <SpringCard
            key={tool.route}
            delay={Math.min(100 + idx * 20, 220)}
            style={[styles.careRow, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => router.push(tool.route as any)}
          >
            <View style={[styles.careIcon, { backgroundColor: colors.floTealLight }]}>
              <Ionicons name={tool.icon} size={18} color={colors.floTeal} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.careTitle, { color: colors.text }]}>{tool.title}</Text>
              <Text style={[styles.careSub, { color: colors.textMuted }]}>{tool.sub}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
          </SpringCard>
        ))}
      </View>

      {/* Week Content */}
      {weekContent && (
        <RevealView delay={140}>
          <View style={[styles.contentCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.contentTitle, { color: colors.text }]}>
              {weekContent.title ?? `${currentWeek}. hafta özeti`}
            </Text>

            <View style={styles.sizeRow}>
              <View style={[styles.sizeBox, { backgroundColor: colors.inputBg }]}>
                <Ionicons name="leaf-outline" size={18} color={toneColor} />
                <Text style={[styles.sizeLabel, { color: colors.textMuted }]}>Boyut</Text>
                <Text style={[styles.sizeValue, { color: colors.text }]}>
                  {weekContent.babySize ?? '—'}
                </Text>
              </View>
              <View style={[styles.sizeBox, { backgroundColor: colors.inputBg }]}>
                <Ionicons name="scale-outline" size={18} color={toneColor} />
                <Text style={[styles.sizeLabel, { color: colors.textMuted }]}>Ağırlık</Text>
                <Text style={[styles.sizeValue, { color: colors.text }]}>
                  {weekContent.babyWeight ?? '—'}
                </Text>
              </View>
            </View>

            <Text style={[styles.sectionLabel, { color: colors.text }]}>Bebekteki gelişmeler</Text>
            <Text style={[styles.sectionText, { color: colors.textSecondary }]}>
              {weekContent.babyDevelopment ?? ''}
            </Text>

            <Text style={[styles.sectionLabel, { color: colors.text }]}>Bedeninizdeki değişimler</Text>
            <Text style={[styles.sectionText, { color: colors.textSecondary }]}>
              {weekContent.motherChanges ?? ''}
            </Text>

            {(weekContent.tips?.length ?? 0) > 0 && (
              <>
                <Text style={[styles.sectionLabel, { color: colors.text }]}>Bu hafta için öneriler</Text>
                {(weekContent.tips ?? []).map((tip, i) => (
                  <View key={i} style={styles.tipRow}>
                    <View style={[styles.tipDot, { backgroundColor: toneColor }]} />
                    <Text style={[styles.tipText, { color: colors.textSecondary }]}>{tip}</Text>
                  </View>
                ))}
              </>
            )}

            {(weekContent.warnings?.length ?? 0) > 0 && (
              <View style={styles.warningBox}>
                <Ionicons name="alert-circle-outline" size={18} color="#B94A48" />
                <View style={{ flex: 1 }}>
                  {(weekContent.warnings ?? []).map((w, i) => (
                    <Text key={i} style={styles.warningText}>
                      {w}
                    </Text>
                  ))}
                </View>
              </View>
            )}
          </View>
        </RevealView>
      )}

      <DatePickerModal
        visible={showDatePicker}
        onClose={() => setShowDatePicker(false)}
        onSelect={handleUpdateLmp}
        selectedDate={lmpDate}
        maxDate={new Date()}
        accentColor={toneColor}
      />

      <Pressable
        style={[styles.endBtn, { borderColor: 'rgba(185,74,72,0.35)', backgroundColor: colors.card }]}
        onPress={handleEndPregnancy}
      >
        <Ionicons name="swap-horizontal-outline" size={18} color="#B94A48" />
        <Text style={styles.endBtnText}>Gebelik takibini bitir ve döngü moduna dön</Text>
      </Pressable>

      <MedicalDisclaimer variant="pregnancy" style={{ marginTop: 12 }} />
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 15,
    marginBottom: 18,
  },
  progressTrack: { height: 7, borderRadius: 4, overflow: 'hidden', width: '100%' },
  progressFill: { height: '100%', borderRadius: 4 },
  progressMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  metaText: { fontFamily: Fonts.sansMedium, fontSize: 12 },
  metaAction: { fontFamily: Fonts.sansBold, fontSize: 12.5 },
  toneRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  tonePill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  toneText: { fontFamily: Fonts.sansSemiBold, fontSize: 12.5 },
  grid2: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
    marginBottom: 18,
  },
  toolCard: {
    width: '48.4%',
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
  },
  toolIconBox: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 9,
  },
  toolTitle: { fontFamily: Fonts.sansBold, fontSize: 14 },
  toolSub: { fontFamily: Fonts.sansRegular, fontSize: 11.5, marginTop: 2 },
  letterCard: {
    borderRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 18,
  },
  letterImg: { width: '100%', height: 116 },
  letterBody: { padding: 15 },
  letterKicker: { fontFamily: Fonts.sansBold, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.8 },
  letterTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 18, marginTop: 2, marginBottom: 6 },
  letterText: { fontFamily: Fonts.sansRegular, fontSize: 13.5, lineHeight: 20 },
  careList: { gap: 8, marginBottom: 18 },
  careRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: 17,
    borderWidth: 1,
  },
  careIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  careTitle: { fontFamily: Fonts.sansBold, fontSize: 14 },
  careSub: { fontFamily: Fonts.sansRegular, fontSize: 12, marginTop: 1 },
  contentCard: { borderRadius: 22, borderWidth: 1, padding: 16, marginBottom: 14 },
  contentTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 19, marginBottom: 12 },
  sizeRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  sizeBox: { flex: 1, borderRadius: 14, padding: 12, alignItems: 'center', gap: 3 },
  sizeLabel: { fontFamily: Fonts.sansMedium, fontSize: 11 },
  sizeValue: { fontFamily: Fonts.sansBold, fontSize: 13.5, textAlign: 'center' },
  sectionLabel: { fontFamily: Fonts.serifSemiBold, fontSize: 15.5, marginTop: 12, marginBottom: 5 },
  sectionText: { fontFamily: Fonts.sansRegular, fontSize: 13.5, lineHeight: 20 },
  tipRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 5 },
  tipDot: { width: 6, height: 6, borderRadius: 3, marginTop: 7 },
  tipText: { flex: 1, fontFamily: Fonts.sansRegular, fontSize: 13, lineHeight: 19 },
  warningBox: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
    borderRadius: 14,
    marginTop: 12,
    backgroundColor: 'rgba(185,74,72,0.09)',
  },
  warningText: { fontFamily: Fonts.sansMedium, color: '#B94A48', fontSize: 12.5, lineHeight: 18 },
  endBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 4,
  },
  endBtnText: { fontFamily: Fonts.sansSemiBold, color: '#B94A48', fontSize: 13.5 },
});
