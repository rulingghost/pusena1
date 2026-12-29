import React, { useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@/src/theme/useTheme';
import { Colors } from '@/src/theme/colors';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import { useAuth } from '@/src/contexts/AuthContext';
import {
  useRelationshipControllerGet,
  useSpecialDatesControllerGetAll,
} from '@/src/api/generated/api';
import { apiClient } from '@/src/api/client';
import { getErrorMessage } from '@/src/api/customFetch';
import { usePartnerInfo, useUnpairPartner } from '@/src/api/bloomClient';
import { copyToClipboard } from '@/src/utils/copyText';
import { isMaleUser } from '@/src/utils/gender';
import { confirmPartnerPair } from '@/src/utils/pairFlow';
import { useQueryClient } from '@tanstack/react-query';
import { CoupleToolsGrid } from '@/src/components/CoupleToolsGrid';
import { LivingThemeBackdrop } from '@/src/components/LivingThemeBackdrop';
import {
  CelebrationBurst,
  FloatingArt,
  RevealView,
  SmoothModalSheet,
  SpringButton,
  SpringCard,
  triggerHaptic,
} from '@/src/components/MotionKit';

export default function PartnerScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const router = useRouter();
  const { user, refreshUser } = useAuth();
  const male = isMaleUser(user);
  const queryClient = useQueryClient();

  const { data: rel, refetch: refetchRel } = useRelationshipControllerGet({
    query: { retry: false },
  });
  const { data: datesData, refetch: refetchDates } = useSpecialDatesControllerGetAll({ page: 1, limit: 10 });
  const { data: partnerInfo, refetch: refetchPartnerInfo } = usePartnerInfo();
  const unpair = useUnpairPartner();
  const [isPairing, setIsPairing] = useState(false);

  const [refreshing, setRefreshing] = useState(false);
  const [showPairModal, setShowPairModal] = useState(false);
  const [partnerCodeInput, setPartnerCodeInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [sentNudge, setSentNudge] = useState<string | null>(null);
  const [celebrateKey, setCelebrateKey] = useState(0);

  const sendQuickNudge = (type: string, label: string) => {
    setSentNudge(type);
    setCelebrateKey((k) => k + 1);
    setTimeout(() => setSentNudge((cur) => (cur === type ? null : cur)), 2000);
    apiClient.post('/api/relationship/live/nudges', { type }).catch((err) => {
      setSentNudge(null);
      Alert.alert('Gönderilemedi', getErrorMessage(err, `${label} isteği iletilemedi.`));
    });
  };

  useFocusEffect(
    React.useCallback(() => {
      refetchPartnerInfo();
    }, [refetchPartnerInfo]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    triggerHaptic('light');
    await Promise.all([refetchRel(), refetchDates(), refetchPartnerInfo()]);
    setRefreshing(false);
  };

  const userObj = user as any;
  const myCode = partnerInfo?.partnerCode || userObj?.partnerCode || '';
  const isPaired = Boolean(partnerInfo?.isPaired || partnerInfo?.paired);
  const partnerDisplayName = partnerInfo?.pairedUserName || partnerInfo?.partnerName || 'Partneriniz';
  const dates = datesData?.items ?? [];

  const copyMyCode = async () => {
    if (!myCode) {
      Alert.alert('Kod yok', 'Partner kodunuz henüz oluşmadı. Sayfayı yenileyin.');
      return;
    }
    const copiedOk = await copyToClipboard(myCode);
    triggerHaptic('success');
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
    if (!copiedOk) Alert.alert('Partner Kodunuz', myCode);
  };

  const shareInvite = async () => {
    triggerHaptic('light');
    try {
      await Share.share({
        message: male
          ? `Pusena'da seninle eşleşmek istiyorum. Uygulamayı indirip Partner Kodumu gir: ${myCode}`
          : `Pusena ile döngü ve sağlık yolculuğumu seninle paylaşıyorum. Uygulamayı indirip Partner Kodumu gir: ${myCode}`,
      });
    } catch {}
  };

  const handlePair = async () => {
    if (!partnerCodeInput.trim()) {
      Alert.alert('Hata', 'Lütfen partnerinizin kodunu girin.');
      return;
    }
    const ok = await confirmPartnerPair({
      partnerCode: partnerCodeInput.trim(),
      myGender: user?.gender,
      onNeedGender: () => {
        setShowPairModal(false);
        router.push('/profile/edit');
      },
    });
    if (!ok) return;
    try {
      setIsPairing(true);
      await apiClient.post('/api/relationship/pair', { partnerCode: partnerCodeInput.trim() });
      await refreshUser();
      await Promise.all([
        refetchPartnerInfo(),
        refetchRel(),
        refetchDates(),
        queryClient.invalidateQueries({ queryKey: ['relationship'] }),
        queryClient.invalidateQueries({ queryKey: ['/api/relationship'] }),
      ]);
      setCelebrateKey((k) => k + 1);
      setShowPairModal(false);
      setPartnerCodeInput('');
    } catch (err: unknown) {
      Alert.alert('Eşleştirme başarısız', getErrorMessage(err, 'Geçersiz partner kodu veya kullanıcı bulunamadı.'));
    } finally {
      setIsPairing(false);
    }
  };

  const handleUnpair = () => {
    Alert.alert('Bağlantıyı kes', 'Partner eşleşmesi her iki hesapta da kaldırılır.', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Kes',
        style: 'destructive',
        onPress: async () => {
          try {
            await unpair.mutateAsync();
            await refreshUser();
            setShowPairModal(false);
          } catch (err) {
            Alert.alert('Hata', getErrorMessage(err, 'Bağlantı kesilemedi.'));
          }
        },
      },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LivingThemeBackdrop />
      <CelebrationBurst triggerKey={celebrateKey} />

      {/* Header */}
      <RevealView delay={20} style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.screenTitle, { color: colors.text }]}>Partner</Text>
            <Text style={[styles.screenSubtitle, { color: colors.textSecondary }]}>
              {isPaired ? `${partnerDisplayName} ile bağlısın` : 'Ortak alanınız için kod ile eşleşin'}
            </Text>
          </View>

          <Pressable
            style={[
              styles.pairStatusBtn,
              { backgroundColor: isPaired ? colors.floTealLight : colors.accentLight },
            ]}
            onPress={() => {
              triggerHaptic('selection');
              setShowPairModal(true);
            }}
          >
            <Ionicons
              name={isPaired ? 'checkmark-circle' : 'link'}
              size={16}
              color={isPaired ? colors.floTeal : colors.primary}
            />
            <Text
              style={[
                styles.pairStatusText,
                { color: isPaired ? colors.floTeal : colors.primary },
              ]}
            >
              {isPaired ? 'Bağlı' : 'Bağla'}
            </Text>
          </Pressable>
        </View>
      </RevealView>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Illustrated Romantic Twilight Banner + Invite Code */}
        <RevealView delay={60}>
          <View style={[styles.heroCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <FloatingArt amplitude={3.5} duration={4200}>
              <View style={styles.heroImgWrap}>
                <Image source={AppImages.onboardPartner} style={styles.heroImg} resizeMode="cover" />
                <LinearGradient
                  colors={['rgba(24,14,24,0.06)', 'rgba(24,14,24,0.62)']}
                  style={StyleSheet.absoluteFill}
                />
                <View style={styles.heroImgCaption}>
                  <Text style={styles.heroCaptionTitle}>
                    {isPaired ? `${partnerDisplayName} ve sen` : 'İkinize özel alan'}
                  </Text>
                  <Text style={styles.heroCaptionSub}>
                    {isPaired
                      ? 'Anlık istekler, özel notlar ve ortak günleriniz burada'
                      : 'Partner kodunu paylaşarak tek dokunuşla bağlan'}
                  </Text>
                </View>
              </View>
            </FloatingArt>

            <View style={[styles.codeBox, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
              <View style={styles.codeTextCol}>
                <Text style={[styles.codeLabel, { color: colors.textMuted }]}>Partner kodun</Text>
                <Text style={[styles.codeValue, { color: colors.text }]} numberOfLines={1} adjustsFontSizeToFit>
                  {myCode || '—'}
                </Text>
              </View>
              <View style={styles.codeBtnRow}>
                <Pressable
                  style={[styles.copyBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={copyMyCode}
                  hitSlop={6}
                >
                  <Ionicons
                    name={copied ? 'checkmark' : 'copy-outline'}
                    size={15}
                    color={copied ? colors.floTeal : colors.primary}
                  />
                  <Text style={[styles.copyBtnText, { color: copied ? colors.floTeal : colors.primary }]}>
                    {copied ? 'Kopyalandı' : 'Kopyala'}
                  </Text>
                </Pressable>
                <Pressable
                  style={[styles.shareBtn, { backgroundColor: colors.primary }]}
                  onPress={shareInvite}
                  hitSlop={6}
                >
                  <Ionicons name="share-social-outline" size={14} color="#FFFFFF" />
                  <Text style={styles.shareBtnText}>Paylaş</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </RevealView>

        {/* Tactile Quick Nudges */}
        {isPaired && (
          <RevealView delay={110} style={styles.nudgeWrap}>
            <Text style={[styles.sectionKicker, { color: colors.textMuted }]}>Küçük dokunuşlar</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.nudgeStrip}>
              {[
                { id: 'massage', icon: 'hand-left-outline' as const, label: 'Masaj' },
                { id: 'calm', icon: 'leaf-outline' as const, label: 'Huzur' },
                { id: 'intimacy', icon: 'heart-outline' as const, label: 'Yakınlık' },
                { id: 'hug', icon: 'happy-outline' as const, label: 'Sarıl' },
              ].map((n) => {
                const sent = sentNudge === n.id;
                return (
                  <Pressable
                    key={n.id}
                    onPress={() => sendQuickNudge(n.id, n.label)}
                    style={[
                      styles.nudgeChip,
                      {
                        backgroundColor: sent ? colors.primary : colors.card,
                        borderColor: sent ? colors.primaryDark : colors.border,
                        borderBottomWidth: 2.5,
                      },
                    ]}
                  >
                    <Ionicons
                      name={sent ? 'checkmark-circle' : n.icon}
                      size={16}
                      color={sent ? '#FFFFFF' : colors.primary}
                    />
                    <Text style={[styles.nudgeChipText, { color: sent ? '#FFFFFF' : colors.text }]}>
                      {sent ? 'Gönderildi' : n.label}
                    </Text>
                  </Pressable>
                );
              })}
              <Pressable
                onPress={() => {
                  triggerHaptic('light');
                  router.push('/story/couple-requests' as any);
                }}
                style={[styles.nudgeChip, { backgroundColor: colors.accentLight, borderColor: colors.border }]}
              >
                <Text style={[styles.nudgeChipText, { color: colors.primary }]}>Tümü</Text>
                <Ionicons name="chevron-forward" size={14} color={colors.primary} />
              </Pressable>
            </ScrollView>
          </RevealView>
        )}

        <RevealView delay={140}>
          <CoupleToolsGrid isPaired={isPaired} />
        </RevealView>

        {/* Relationship Details */}
        {rel && (
          <SpringCard
            delay={170}
            onPress={() => router.push('/story/couple-profile')}
            style={[styles.relationshipDetailsCard, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <View style={styles.relDetailHeader}>
              <Text style={[styles.relDetailTitle, { color: colors.text }]}>Birliktelik özeti</Text>
              <Text style={[styles.relEditLink, { color: colors.primary }]}>Düzenle</Text>
            </View>
            <View style={[styles.statRow, { backgroundColor: colors.accentLight }]}>
              <View style={[styles.statIconWrap, { backgroundColor: colors.card }]}>
                <Ionicons name="heart-outline" size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Birlikte geçen süre</Text>
                <Text style={[styles.statValue, { color: colors.text }]}>
                  {rel.daysTogether || 0} gün ({Math.floor((rel.daysTogether || 0) / 365)} yıl{' '}
                  {Math.floor(((rel.daysTogether || 0) % 365) / 30)} ay)
                </Text>
              </View>
            </View>
          </SpringCard>
        )}

        {/* Special Dates */}
        <RevealView delay={200} style={styles.datesHeaderRow}>
          <Text style={[styles.sectionHeading, { color: colors.text }]}>Özel günler</Text>
          <Pressable
            style={[styles.addDatePill, { backgroundColor: colors.accentLight }]}
            onPress={() => {
              triggerHaptic('light');
              router.push('/story/create-date');
            }}
          >
            <Ionicons name="add" size={16} color={colors.primary} />
            <Text style={[styles.addDatePillText, { color: colors.primary }]}>Ekle</Text>
          </Pressable>
        </RevealView>

        {dates.length === 0 ? (
          <RevealView
            delay={220}
            style={[styles.emptyDatesCard, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <View style={[styles.emptyIconCircle, { backgroundColor: colors.accentLight }]}>
              <Ionicons name="calendar-outline" size={22} color={colors.primary} />
            </View>
            <Text style={[styles.emptyDatesText, { color: colors.text }]}>Henüz özel gün eklenmedi</Text>
            <Text style={[styles.emptyDatesSub, { color: colors.textMuted }]}>
              Yıldönümü, doğum günü ve unutulmaz anlarınızı birlikte saklayın
            </Text>
          </RevealView>
        ) : (
          dates.map((d, idx) => (
            <SpringCard
              key={d.id}
              delay={210 + idx * 35}
              style={[styles.dateCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => router.push(`/story/dates?id=${d.id}`)}
            >
              <View style={[styles.dateIconBox, { backgroundColor: colors.accentLight }]}>
                <Ionicons name="gift-outline" size={18} color={colors.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={[styles.dateTitle, { color: colors.text }]}>{d.title}</Text>
                <Text style={[styles.dateSubtitle, { color: colors.textMuted }]}>
                  {d.date ? new Date(d.date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) : ''}
                </Text>
              </View>
              <View style={[styles.daysLeftBadge, { backgroundColor: colors.accentLight }]}>
                <Text style={[styles.daysLeftText, { color: colors.primary }]}>
                  {d.daysUntil === 0 ? 'Bugün' : `${d.daysUntil ?? '?'} gün`}
                </Text>
              </View>
            </SpringCard>
          ))
        )}

        <View style={{ height: 112 }} />
      </ScrollView>

      {/* Smooth Bottom Sheet Pair Modal */}
      <SmoothModalSheet
        visible={showPairModal}
        onClose={() => setShowPairModal(false)}
        title={isPaired ? 'Partner bağlantısı' : 'Partneri bağla'}
        subtitle={
          isPaired
            ? `${partnerDisplayName} ile eşleştiniz`
            : 'Partnerinizin ekranındaki eşleşme kodunu girin'
        }
      >
        {isPaired ? (
          <View style={{ gap: 14 }}>
            <Text style={[styles.modalDesc, { color: colors.textSecondary }]}>
              Sohbet, küçük dokunuşlar, özel günler ve konum yalnızca ikiniz arasında paylaşılır.
            </Text>
            <SpringButton
              title={unpair.isPending ? 'Kesiliyor...' : 'Bağlantıyı kes'}
              color={Colors.danger}
              lipColor="#9E3030"
              onPress={handleUnpair}
              disabled={unpair.isPending}
            />
          </View>
        ) : (
          <View style={{ gap: 14 }}>
            <TextInput
              style={[
                styles.modalInput,
                { backgroundColor: colors.inputBg, color: colors.text, borderColor: colors.border },
              ]}
              placeholder="Örn: PS-9X2K4A"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="characters"
              autoCorrect={false}
              value={partnerCodeInput}
              onChangeText={setPartnerCodeInput}
            />
            <SpringButton
              title={isPairing ? 'Eşleştiriliyor...' : 'Eşleştir'}
              icon="heart-outline"
              onPress={handlePair}
              loading={isPairing}
              disabled={isPairing}
            />
          </View>
        )}
      </SmoothModalSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 18, paddingBottom: 10 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  screenTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 28, letterSpacing: -0.3 },
  screenSubtitle: { fontFamily: Fonts.sansRegular, fontSize: 13, marginTop: 2 },
  pairStatusBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 16,
  },
  pairStatusText: { fontFamily: Fonts.sansBold, fontSize: 12.5 },
  scrollContent: { paddingHorizontal: 18, paddingTop: 6 },
  heroCard: {
    borderRadius: 28,
    borderWidth: 1,
    padding: 12,
    marginBottom: 16,
    gap: 12,
  },
  heroImgWrap: {
    height: 156,
    borderRadius: 20,
    overflow: 'hidden',
    position: 'relative',
  },
  heroImg: { width: '100%', height: '100%' },
  heroImgCaption: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 12,
  },
  heroCaptionTitle: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 20,
    color: '#FFFFFF',
  },
  heroCaptionSub: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 2,
  },
  codeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 18,
    borderWidth: 1,
    gap: 10,
  },
  codeTextCol: { flex: 1 },
  codeLabel: { fontFamily: Fonts.sansBold, fontSize: 10, letterSpacing: 1 },
  codeValue: { fontFamily: Fonts.sansBold, fontSize: 17, marginTop: 2 },
  codeBtnRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  copyBtnText: { fontFamily: Fonts.sansBold, fontSize: 12 },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
  },
  shareBtnText: { fontFamily: Fonts.sansBold, fontSize: 12, color: '#FFFFFF' },
  nudgeWrap: { marginBottom: 14 },
  sectionKicker: {
    fontFamily: Fonts.sansBold,
    fontSize: 11,
    letterSpacing: 1.1,
    marginBottom: 8,
    paddingLeft: 4,
  },
  nudgeStrip: { gap: 8, paddingBottom: 4 },
  nudgeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    borderWidth: 1,
  },
  nudgeChipText: { fontFamily: Fonts.sansBold, fontSize: 13 },
  relationshipDetailsCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
    marginTop: 14,
    marginBottom: 18,
  },
  relDetailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  relDetailTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 17 },
  relEditLink: { fontFamily: Fonts.sansBold, fontSize: 12.5 },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
  },
  statIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statLabel: { fontFamily: Fonts.sansMedium, fontSize: 11.5 },
  statValue: { fontFamily: Fonts.sansBold, fontSize: 14.5, marginTop: 2 },
  datesHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 12,
  },
  sectionHeading: { fontFamily: Fonts.serifSemiBold, fontSize: 20 },
  addDatePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
  },
  addDatePillText: { fontFamily: Fonts.sansBold, fontSize: 12.5 },
  emptyDatesCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  emptyDatesText: { fontFamily: Fonts.serifSemiBold, fontSize: 16.5 },
  emptyDatesSub: { fontFamily: Fonts.sansRegular, fontSize: 13, textAlign: 'center', lineHeight: 19 },
  dateCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 22,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
  },
  dateIconBox: {
    width: 42,
    height: 42,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateTitle: { fontFamily: Fonts.sansBold, fontSize: 14.5 },
  dateSubtitle: { fontFamily: Fonts.sansRegular, fontSize: 12.5, marginTop: 2 },
  daysLeftBadge: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 12 },
  daysLeftText: { fontFamily: Fonts.sansBold, fontSize: 12 },
  modalDesc: { fontFamily: Fonts.sansRegular, fontSize: 14, lineHeight: 21 },
  modalInput: {
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontFamily: Fonts.sansSemiBold,
    fontSize: 16,
    letterSpacing: 1,
  },
});
