import React from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import {
  useRelationshipControllerGet,
  useSpecialDatesControllerGetAll,
  useSpecialDatesControllerGetById,
  useSpecialDatesControllerRemove,
} from '@/src/api/generated/api';
import { LoadingScreen } from '@/src/components/LoadingScreen';
import {
  EditorialEmptyState,
  EditorialScreen,
  IllustratedBanner,
} from '@/src/components/ScreenShell';
import { RevealView, triggerHaptic } from '@/src/components/MotionKit';

export default function DateDetailScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { id = '' } = useLocalSearchParams();
  const dateId = String(id);

  const { data, isLoading } = useSpecialDatesControllerGetById(dateId, { query: { enabled: !!dateId } });
  const { data: rel, isLoading: relLoading } = useRelationshipControllerGet();
  const { data: allDatesData } = useSpecialDatesControllerGetAll(
    { page: 1, limit: 10 },
    { query: { enabled: !dateId } },
  );
  const removeMutation = useSpecialDatesControllerRemove();

  const handleDelete = () => {
    if (!dateId) return;
    Alert.alert('Sil', 'Bu özel günü silmek istediğinize emin misiniz?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: () => {
          removeMutation.mutate(
            { id: dateId },
            {
              onSuccess: () => {
                queryClient.invalidateQueries({ queryKey: ['/api/special-dates'] });
                router.back();
              },
            },
          );
        },
      },
    ]);
  };

  if (isLoading || relLoading) return <LoadingScreen />;

  const startDate = rel?.startDate ? new Date(rel.startDate) : null;
  const daysTogether = rel?.daysTogether ?? 0;
  const years = Math.floor(daysTogether / 365);
  const months = Math.floor((daysTogether % 365) / 30);
  const remainDays = daysTogether % 30;

  let daysUntilAnniversary = 0;
  let nextAnniversaryYear = 1;
  let thisYearAnn = new Date();
  if (startDate) {
    const now = new Date();
    thisYearAnn = new Date(now.getFullYear(), startDate.getMonth(), startDate.getDate());
    if (thisYearAnn < now) thisYearAnn.setFullYear(thisYearAnn.getFullYear() + 1);
    daysUntilAnniversary = Math.max(0, Math.ceil((thisYearAnn.getTime() - now.getTime()) / 86400000));
    nextAnniversaryYear = Math.max(1, thisYearAnn.getFullYear() - startDate.getFullYear());
  }

  const specialDatesList = allDatesData?.items ?? [];

  return (
    <EditorialScreen
      kicker="Birlikte geçen zaman"
      title={dateId ? 'Özel gün' : 'Özel günler ve yıldönümü'}
      rightAction={
        dateId ? (
          <Pressable
            onPress={handleDelete}
            style={[styles.iconBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <Ionicons name="trash-outline" size={18} color="#B94A48" />
          </Pressable>
        ) : (
          <Pressable
            onPress={() => router.push('/story/couple-profile')}
            style={[styles.iconBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <Ionicons name="create-outline" size={18} color={colors.primary} />
          </Pressable>
        )
      }
    >
      {dateId && data && (
        <RevealView delay={25}>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, marginBottom: 16 }]}>
            <View style={[styles.badgeCircle, { backgroundColor: colors.accentLight }]}>
              <Ionicons name="gift-outline" size={26} color={colors.primary} />
            </View>
            <Text style={[styles.title, { color: colors.text }]}>{data.title ?? ''}</Text>
            <Text style={[styles.date, { color: colors.primary }]}>
              {data.date
                ? new Date(data.date).toLocaleDateString('tr-TR', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })
                : ''}
            </Text>
            {data.daysUntil != null && (
              <View style={[styles.daysBadge, { backgroundColor: data.daysUntil === 0 ? colors.floTealLight : colors.accentLight }]}>
                <Text style={[styles.daysBadgeText, { color: data.daysUntil === 0 ? colors.floTeal : colors.primary }]}>
                  {data.daysUntil === 0 ? 'Bugün' : `${data.daysUntil} gün kaldı`}
                </Text>
              </View>
            )}
            {data.description ? (
              <Text style={[styles.desc, { color: colors.textSecondary }]}>{data.description}</Text>
            ) : null}
            <View style={styles.infoRow}>
              <Ionicons name={data.isRecurring ? 'repeat-outline' : 'calendar-outline'} size={16} color={colors.textMuted} />
              <Text style={[styles.infoText, { color: colors.textMuted }]}>
                {data.isRecurring ? 'Her yıl tekrarlanır' : 'Tek seferlik'}
              </Text>
            </View>
            {(data.reminderDaysList?.length ?? 0) > 0 && (
              <View style={[styles.reminderInfo, { borderTopColor: colors.border }]}>
                <Ionicons name="notifications-outline" size={16} color={colors.primary} />
                <Text style={[styles.reminderText, { color: colors.textSecondary }]}>
                  Hatırlatma:{' '}
                  {(data.reminderDaysList ?? [])
                    .map((d) =>
                      d === 0 ? 'Aynı gün' : d === 1 ? '1 gün önce' : d === 7 ? '1 hafta önce' : d === 30 ? '1 ay önce' : `${d} gün önce`,
                    )
                    .join(', ')}
                </Text>
              </View>
            )}
          </View>
        </RevealView>
      )}

      {rel && startDate ? (
        <View style={{ gap: 12 }}>
          <IllustratedBanner
            image={AppImages.onboardPartner}
            kicker="İlişki özeti"
            title={rel.partnerName ?? 'Partneriniz'}
            subtitle={`Başlangıç: ${startDate.toLocaleDateString('tr-TR', { year: 'numeric', month: 'long', day: 'numeric' })}`}
            height={146}
          />

          <View style={[styles.counterCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.counterIcon, { backgroundColor: colors.accentLight }]}>
              <Ionicons name="time-outline" size={22} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.counterLabel, { color: colors.textMuted }]}>Birlikte geçen süre</Text>
              <Text style={[styles.counterValue, { color: colors.text }]}>
                {years > 0 ? `${years} yıl ` : ''}{months > 0 ? `${months} ay ` : ''}{remainDays} gün
              </Text>
              <Text style={[styles.counterSub, { color: colors.primary }]}>Toplam {daysTogether} gün</Text>
            </View>
          </View>

          <View style={[styles.counterCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.counterIcon, { backgroundColor: colors.floTealLight }]}>
              <Ionicons name="gift-outline" size={22} color={colors.floTeal} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.counterLabel, { color: colors.textMuted }]}>
                {nextAnniversaryYear}. yıldönümüne kalan
              </Text>
              <Text style={[styles.counterValue, { color: colors.floTeal }]}>
                {daysUntilAnniversary === 0 ? 'Bugün yıldönümünüz' : `${daysUntilAnniversary} gün`}
              </Text>
              <Text style={[styles.counterSub, { color: colors.textSecondary }]}>
                {thisYearAnn.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
              </Text>
            </View>
          </View>

          <Pressable
            style={[styles.editBtn, { borderColor: colors.border, backgroundColor: colors.card }]}
            onPress={() => {
              triggerHaptic('selection');
              router.push('/story/couple-profile');
            }}
          >
            <Ionicons name="create-outline" size={17} color={colors.primary} />
            <Text style={[styles.editBtnText, { color: colors.primary }]}>İlişki bilgilerini düzenle</Text>
          </Pressable>

          {!dateId && specialDatesList.length > 0 && (
            <View style={{ marginTop: 8, gap: 8 }}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Kayıtlı özel günler</Text>
              {specialDatesList.map((sd) => (
                <Pressable
                  key={sd?.id}
                  style={[styles.miniDateCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={() => router.push(`/story/dates?id=${sd?.id}`)}
                >
                  <View style={[styles.miniDateIcon, { backgroundColor: colors.accentLight }]}>
                    <Ionicons name="heart-outline" size={17} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.miniDateTitle, { color: colors.text }]}>{sd?.title}</Text>
                    <Text style={[styles.miniDateSubtitle, { color: colors.textMuted }]}>
                      {sd?.date ? new Date(sd.date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) : ''}
                    </Text>
                  </View>
                  <View style={[styles.miniBadge, { backgroundColor: colors.accentLight }]}>
                    <Text style={[styles.miniBadgeText, { color: colors.primary }]}>
                      {sd?.daysUntil === 0 ? 'Bugün' : `${sd?.daysUntil ?? '?'} gün`}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      ) : (
        <EditorialEmptyState
          icon="calendar-outline"
          title="Henüz ilişki bilgisi yok"
          message="Partnerinizle başlangıç tarihinizi ekleyerek geri sayımı başlatabilirsiniz."
          actionLabel="Bilgi ekle"
          onAction={() => router.push('/setup/relationship')}
        />
      )}
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  iconBtn: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: 22, borderWidth: 1, padding: 22, alignItems: 'center' },
  badgeCircle: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  title: { fontFamily: Fonts.serifSemiBold, fontSize: 23, marginBottom: 5, textAlign: 'center' },
  date: { fontFamily: Fonts.sansSemiBold, fontSize: 15, marginBottom: 12 },
  daysBadge: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12, marginBottom: 12 },
  daysBadgeText: { fontFamily: Fonts.sansBold, fontSize: 15 },
  desc: { fontFamily: Fonts.sansRegular, fontSize: 14, lineHeight: 20, textAlign: 'center', marginBottom: 12 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  infoText: { fontFamily: Fonts.sansMedium, fontSize: 13 },
  reminderInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    width: '100%',
  },
  reminderText: { fontFamily: Fonts.sansRegular, fontSize: 13, flex: 1 },
  counterCard: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 20, borderWidth: 1 },
  counterIcon: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  counterLabel: { fontFamily: Fonts.sansMedium, fontSize: 12, marginBottom: 2 },
  counterValue: { fontFamily: Fonts.serifSemiBold, fontSize: 21 },
  counterSub: { fontFamily: Fonts.sansSemiBold, fontSize: 12.5, marginTop: 2 },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  editBtnText: { fontFamily: Fonts.sansBold, fontSize: 14 },
  sectionTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 18, marginBottom: 4 },
  miniDateCard: { flexDirection: 'row', alignItems: 'center', padding: 13, borderRadius: 17, borderWidth: 1, gap: 12 },
  miniDateIcon: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  miniDateTitle: { fontFamily: Fonts.sansBold, fontSize: 14.5 },
  miniDateSubtitle: { fontFamily: Fonts.sansRegular, fontSize: 12, marginTop: 2 },
  miniBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  miniBadgeText: { fontFamily: Fonts.sansBold, fontSize: 12 },
});
