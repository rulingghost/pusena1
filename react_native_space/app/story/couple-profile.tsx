import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import {
  useRelationshipControllerCreate,
  useRelationshipControllerGet,
  useRelationshipControllerUpdate,
} from '@/src/api/generated/api';
import { LoadingScreen } from '@/src/components/LoadingScreen';
import { DatePickerModal } from '@/src/components/DatePickerModal';
import { customFetch, getErrorMessage } from '@/src/api/customFetch';
import { useAuth } from '@/src/contexts/AuthContext';
import { copyToClipboard } from '@/src/utils/copyText';
import { localDateKey } from '@/src/utils/dateOnly';
import { stopPartnerLocationShare } from '@/src/location/backgroundShare';
import { confirmPartnerPair } from '@/src/utils/pairFlow';
import { EditorialScreen } from '@/src/components/ScreenShell';
import { RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

export default function CoupleProfileScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, refreshUser } = useAuth();

  const { data: rel, isLoading } = useRelationshipControllerGet();
  const updateMutation = useRelationshipControllerUpdate();
  const createMutation = useRelationshipControllerCreate();

  const [partnerName, setPartnerName] = useState('');
  const [startDate, setStartDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [partnerCodeInput, setPartnerCodeInput] = useState('');
  const [isPairing, setIsPairing] = useState(false);

  const { data: partnerInfo, refetch: refetchPartnerInfo } = useQuery<{
    partnerCode: string;
    isPaired: boolean;
    pairedUserName?: string;
    pairedUserEmail?: string;
  }>({
    queryKey: ['partner-info'],
    queryFn: () => customFetch('/api/relationship/partner-info'),
  });

  useEffect(() => {
    if (rel) {
      setPartnerName(rel.partnerName ?? '');
      if (rel.startDate) setStartDate(new Date(rel.startDate));
    }
  }, [rel]);

  const handlePair = async () => {
    if (!partnerCodeInput.trim()) {
      Alert.alert('Uyarı', 'Lütfen partnerinizin kodunu girin.');
      return;
    }
    try {
      const confirmed = await confirmPartnerPair({
        partnerCode: partnerCodeInput.trim(),
        myGender: user?.gender,
        onNeedGender: () => router.push('/profile/edit'),
      });
      if (!confirmed) return;
      setIsPairing(true);
      const res = (await customFetch('/api/relationship/pair', {
        method: 'POST',
        body: JSON.stringify({ partnerCode: partnerCodeInput.trim() }),
      })) as any;
      await refreshUser();
      await refetchPartnerInfo();
      await queryClient.invalidateQueries({ queryKey: ['/api/relationship'] });
      await queryClient.invalidateQueries({ queryKey: ['/api/dashboard'] });
      await queryClient.invalidateQueries({ queryKey: ['relationship'] });
      triggerHaptic('success');
      Alert.alert('Eşleştiniz', `${res.pairedUserName || res.partnerName || 'Partneriniz'} ile bağlantı kuruldu.`);
      setPartnerCodeInput('');
    } catch (e: unknown) {
      Alert.alert('Eşleştirme hatası', getErrorMessage(e, 'Geçersiz partner kodu veya bir hata oluştu.'));
    } finally {
      setIsPairing(false);
    }
  };

  const handleSave = () => {
    if (!partnerName.trim()) {
      Alert.alert('Uyarı', 'Lütfen partnerinizin adını girin.');
      return;
    }
    const payload = { partnerName: partnerName.trim(), startDate: localDateKey(startDate) };

    if (rel?.id) {
      updateMutation.mutate(
        { id: rel.id, data: payload },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['/api/relationship'] });
            queryClient.invalidateQueries({ queryKey: ['/api/dashboard'] });
            triggerHaptic('success');
            Alert.alert('Kaydedildi', 'İlişki bilgileri güncellendi.');
            router.back();
          },
          onError: () => Alert.alert('Hata', 'Güncelleme başarısız.'),
        },
      );
    } else {
      createMutation.mutate(
        { data: payload },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['/api/relationship'] });
            queryClient.invalidateQueries({ queryKey: ['/api/dashboard'] });
            triggerHaptic('success');
            Alert.alert('Kaydedildi', 'İlişki bilgileri kaydedildi.');
            router.back();
          },
          onError: () => Alert.alert('Hata', 'Kayıt başarısız.'),
        },
      );
    }
  };

  if (isLoading && !rel && !partnerInfo) return <LoadingScreen />;

  const isPending = updateMutation.isPending || createMutation.isPending;
  const myPartnerCode = partnerInfo?.partnerCode || (user as any)?.partnerCode || '';

  return (
    <EditorialScreen
      kicker="Ortak hesap"
      title="İlişki ve eşleştirme"
      subtitle="Partner kodunuz ve birliktelik bilgileriniz"
      keyboardAware
    >
      <RevealView delay={25}>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="link-outline" size={20} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Canlı partner bağlantısı</Text>
          </View>
          <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
            Eşleştiğinizde özel günler, günlük sorular ve notlar iki hesapta ortak görünür.
          </Text>

          <Pressable
            style={[styles.codeBox, { backgroundColor: colors.inputBg, borderColor: colors.border }]}
            onPress={async () => {
              if (!myPartnerCode) return;
              const ok = await copyToClipboard(myPartnerCode);
              triggerHaptic('success');
              Alert.alert(ok ? 'Kopyalandı' : 'Partner kodunuz', myPartnerCode);
            }}
          >
            <View>
              <Text style={[styles.codeLabel, { color: colors.textMuted }]}>Sizin partner kodunuz</Text>
              <Text style={[styles.codeVal, { color: colors.primary }]}>{myPartnerCode || '—'}</Text>
            </View>
            <Ionicons name="copy-outline" size={19} color={colors.primary} />
          </Pressable>

          {partnerInfo?.isPaired ? (
            <View style={[styles.pairedBadge, { backgroundColor: colors.floTealLight, borderColor: colors.floTeal + '40' }]}>
              <Ionicons name="checkmark-circle-outline" size={21} color={colors.floTeal} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.pairedTitle, { color: colors.floTeal }]}>Eşleşme aktif</Text>
                <Text style={[styles.pairedSub, { color: colors.textSecondary }]}>
                  {partnerInfo.pairedUserName}
                  {partnerInfo.pairedUserEmail ? ` (${partnerInfo.pairedUserEmail})` : ''}
                </Text>
              </View>
              <Pressable
                onPress={() => {
                  Alert.alert('Bağlantıyı kes', 'Eşleşme her iki hesapta da kaldırılır.', [
                    { text: 'Vazgeç', style: 'cancel' },
                    {
                      text: 'Kes',
                      style: 'destructive',
                      onPress: async () => {
                        try {
                          await stopPartnerLocationShare().catch(() => {});
                          await AsyncStorage.setItem('partner_location_sharing', '0').catch(() => {});
                          await customFetch('/api/relationship/unpair', { method: 'POST' });
                          await refreshUser();
                          await refetchPartnerInfo();
                          await queryClient.invalidateQueries({ queryKey: ['/api/relationship'] });
                          await queryClient.invalidateQueries({ queryKey: ['/api/relationship/live/location'] });
                          await queryClient.invalidateQueries({ queryKey: ['relationship'] });
                        } catch (e) {
                          Alert.alert('Hata', getErrorMessage(e, 'Bağlantı kesilemedi.'));
                        }
                      },
                    },
                  ]);
                }}
              >
                <Text style={styles.unpairText}>Kes</Text>
              </Pressable>
            </View>
          ) : (
            <View style={{ marginTop: 12, gap: 10 }}>
              <Text style={[styles.label, { color: colors.text }]}>Partnerinizin kodu</Text>
              <View style={[styles.inputBox, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
                <Ionicons name="qr-code-outline" size={18} color={colors.primary} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  value={partnerCodeInput}
                  onChangeText={setPartnerCodeInput}
                  placeholder="Örn. PS-9X2K4A"
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="characters"
                  autoCorrect={false}
                />
              </View>
              <SpringButton
                title={isPairing ? 'Bağlanıyor...' : 'Partner ile eşleş'}
                icon="heart-outline"
                onPress={handlePair}
                loading={isPairing}
                disabled={isPairing}
              />
            </View>
          )}
        </View>
      </RevealView>

      <RevealView delay={55}>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, marginTop: 14 }]}>
          <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 10 }]}>
            Birliktelik bilgileri
          </Text>

          <Text style={[styles.label, { color: colors.text }]}>Partnerinizin adı</Text>
          <View style={[styles.inputBox, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
            <Ionicons name="person-outline" size={18} color={colors.primary} />
            <TextInput
              style={[styles.input, { color: colors.text }]}
              value={partnerName}
              onChangeText={setPartnerName}
              placeholder="Partner adı"
              placeholderTextColor={colors.textMuted}
            />
          </View>

          <Text style={[styles.label, { color: colors.text }]}>Birliktelik başlangıç tarihi</Text>
          <Pressable
            style={[styles.inputBox, { backgroundColor: colors.inputBg, borderColor: colors.border }]}
            onPress={() => {
              triggerHaptic('selection');
              setShowDatePicker(true);
            }}
          >
            <Ionicons name="calendar-outline" size={18} color={colors.primary} />
            <Text style={[styles.inputText, { color: colors.text }]}>
              {startDate.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
            </Text>
          </Pressable>

          <DatePickerModal
            visible={showDatePicker}
            onClose={() => setShowDatePicker(false)}
            onSelect={(d) => setStartDate(d)}
            selectedDate={startDate}
            maxDate={new Date()}
            accentColor={colors.primary}
          />

          <View style={{ marginTop: 16 }}>
            <SpringButton
              title={isPending ? 'Kaydediliyor...' : 'Bilgileri kaydet'}
              icon="checkmark-circle-outline"
              onPress={handleSave}
              loading={isPending}
              disabled={isPending}
            />
          </View>
        </View>
      </RevealView>
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 22, padding: 18, borderWidth: 1 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  sectionTitle: { fontFamily: Fonts.serifSemiBold, fontSize: 18 },
  sectionDesc: { fontFamily: Fonts.sansRegular, fontSize: 13, lineHeight: 19, marginBottom: 12 },
  codeBox: {
    padding: 14,
    borderRadius: 15,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  codeLabel: { fontFamily: Fonts.sansSemiBold, fontSize: 11.5 },
  codeVal: { fontFamily: Fonts.serifSemiBold, fontSize: 22, letterSpacing: 1.4, marginTop: 2 },
  pairedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
    borderRadius: 15,
    borderWidth: 1,
    marginTop: 12,
  },
  pairedTitle: { fontFamily: Fonts.sansBold, fontSize: 13.5 },
  pairedSub: { fontFamily: Fonts.sansRegular, fontSize: 12, marginTop: 1 },
  unpairText: { fontFamily: Fonts.sansBold, color: '#B94A48', fontSize: 12.5 },
  label: { fontFamily: Fonts.sansSemiBold, fontSize: 13, marginBottom: 6, marginTop: 8 },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 15,
    paddingHorizontal: 14,
    height: 50,
  },
  input: { flex: 1, fontFamily: Fonts.sansRegular, fontSize: 14.5 },
  inputText: { fontFamily: Fonts.sansMedium, fontSize: 14.5 },
});
