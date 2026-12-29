import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import { usePartnerGuide, type PartnerGuide } from '@/src/api/bloomClient';
import { isMaleUser } from '@/src/utils/gender';
import { useAuth } from '@/src/contexts/AuthContext';
import {
  EditorialEmptyState,
  EditorialScreen,
  IllustratedBanner,
} from '@/src/components/ScreenShell';
import { RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

function buildPersonalizationCaption(guide: PartnerGuide): string {
  const parts: string[] = [];
  if (guide.perspective === 'male') parts.push('partner bakış açısı');
  else if (guide.perspective === 'female') parts.push('anne adayı bakış açısı');
  else parts.push('genel bakış açısı');

  if (guide.pregnancyWeek != null) {
    parts.push(`hamileliğin ${guide.pregnancyWeek}. haftası`);
  } else if (guide.cyclePhase) {
    parts.push(guide.cycleDay != null ? `${guide.cyclePhase} (gün ${guide.cycleDay})` : guide.cyclePhase);
  } else if (guide.cycleDay != null) {
    parts.push(`döngünün ${guide.cycleDay}. günü`);
  }

  if (guide.isPaired && guide.partnerName) {
    parts.push(guide.partnerName);
  }
  return parts.join(' · ');
}

export default function PartnerGuideScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const male = isMaleUser(user);
  const router = useRouter();

  const { data, isLoading } = usePartnerGuide();
  const sections = data?.sections ?? [];
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);

  useEffect(() => {
    if (sections.length === 0) return;
    setActiveSectionId((current) =>
      current && sections.some((s) => s.id === current) ? current : sections[0].id,
    );
  }, [sections]);

  const activeSection = sections.find((s) => s.id === activeSectionId) ?? sections[0] ?? null;

  if (isLoading) {
    return (
      <EditorialScreen kicker="Destek rehberi" title="Partner rehberi">
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 48 }} />
      </EditorialScreen>
    );
  }

  if (!data) {
    return (
      <EditorialScreen kicker="Destek rehberi" title="Partner rehberi">
        <EditorialEmptyState
          icon="heart-outline"
          title="Rehber yüklenemedi"
          message="Bağlantınızı kontrol edip biraz sonra tekrar deneyin."
        />
      </EditorialScreen>
    );
  }

  return (
    <EditorialScreen
      kicker={male ? 'Eşinize destek' : 'İkiniz için'}
      title="Partner rehberi"
      subtitle={
        male
          ? 'Eşinizin dönemine göre hazırlanmış pratik ipuçları'
          : 'Bulunduğunuz döneme göre destek notları'
      }
    >
      <IllustratedBanner
        image={AppImages.artPartnerSupport}
        height={152}
        kicker="Kişiselleştirildi"
        title={data.headline}
        subtitle={buildPersonalizationCaption(data)}
      />

      {data.viewerGender == null && (
        <RevealView delay={25}>
          <View style={[styles.infoBanner, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
            <View style={{ flex: 1, gap: 10 }}>
              <Text style={[styles.infoText, { color: colors.textSecondary }]}>
                Rehberi size göre uyarlamak için profilinizde cinsiyet bilgisi seçili olmalıdır.
              </Text>
              <SpringButton
                title="Profili düzenle"
                onPress={() => router.push('/profile/edit')}
              />
            </View>
          </View>
        </RevealView>
      )}

      {sections.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabRow}>
          {sections.map((section) => {
            const active = activeSection?.id === section.id;
            return (
              <Pressable
                key={section.id}
                onPress={() => {
                  triggerHaptic('selection');
                  setActiveSectionId(section.id);
                }}
                style={[
                  styles.tabChip,
                  {
                    backgroundColor: active ? colors.floTeal : colors.card,
                    borderColor: active ? colors.floTeal : colors.border,
                  },
                ]}
              >
                <Text style={[styles.tabText, { color: active ? '#FFFFFF' : colors.textSecondary }]}>
                  {section.title}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      {activeSection ? (
        <RevealView key={activeSection.id} delay={20}>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>{activeSection.title}</Text>
            {!!activeSection.subtitle && (
              <Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>
                {activeSection.subtitle}
              </Text>
            )}
            <View style={{ gap: 10 }}>
              {activeSection.tips.map((tip, idx) => (
                <View key={`${activeSection.id}-${idx}`} style={[styles.tipBox, { backgroundColor: colors.inputBg }]}>
                  <View style={[styles.tipDot, { backgroundColor: colors.floTeal }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.tipTitle, { color: colors.text }]}>{tip.title}</Text>
                    <Text style={[styles.tipDesc, { color: colors.textSecondary }]}>{tip.body}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </RevealView>
      ) : (
        <EditorialEmptyState
          icon="book-outline"
          title="Henüz içerik yok"
          message="Profil ve takip verilerinizi tamamladıkça size özel bölümler burada görünür."
        />
      )}
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  infoBanner: { flexDirection: 'row', gap: 10, padding: 14, borderRadius: 18, borderWidth: 1, marginBottom: 14 },
  infoText: { fontFamily: Fonts.sansRegular, fontSize: 13, lineHeight: 19 },
  tabRow: { gap: 8, paddingBottom: 12 },
  tabChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16, borderWidth: 1 },
  tabText: { fontFamily: Fonts.sansSemiBold, fontSize: 12.5 },
  card: { padding: 18, borderRadius: 22, borderWidth: 1 },
  cardTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 19, marginBottom: 4 },
  cardSubtitle: { fontFamily: Fonts.sansRegular, fontSize: 13.5, lineHeight: 19, marginBottom: 14 },
  tipBox: { flexDirection: 'row', gap: 11, alignItems: 'flex-start', padding: 13, borderRadius: 14 },
  tipDot: { width: 7, height: 7, borderRadius: 3.5, marginTop: 7 },
  tipTitle: { fontFamily: Fonts.sansBold, fontSize: 14, marginBottom: 2 },
  tipDesc: { fontFamily: Fonts.sansRegular, fontSize: 13, lineHeight: 19 },
});
