import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import { relationshipControllerCreate } from '@/src/api/generated/api';
import { useAuth } from '@/src/contexts/AuthContext';
import { DatePickerModal } from '@/src/components/DatePickerModal';
import { customFetch, getErrorMessage } from '@/src/api/customFetch';
import { localDateKey } from '@/src/utils/dateOnly';
import { finishOnboarding } from '@/src/utils/onboarding';
import { EditorialScreen, IllustratedBanner } from '@/src/components/ScreenShell';
import { RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

export default function RelationshipSetupScreen() {
  const { colors } = useTheme();
  const { user, refreshUser } = useAuth();

  const [partnerName, setPartnerName] = useState('');
  const [startDate, setStartDate] = useState(new Date());
  const [partnerCode, setPartnerCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);

  const goHome = async () => {
    if (!user?.hasCompletedSetup) {
      await finishOnboarding(refreshUser);
    }
    router.replace('/tabs/home');
  };

  const handleContinue = async () => {
    setIsLoading(true);
    try {
      if (partnerName.trim()) {
        await relationshipControllerCreate({
          startDate: localDateKey(startDate),
          partnerName: partnerName.trim(),
        });
      }

      if (partnerCode.trim()) {
        try {
          await customFetch('/api/relationship/pair', {
            method: 'POST',
            body: JSON.stringify({ partnerCode: partnerCode.trim() }),
          });
        } catch (pairErr) {
          Alert.alert(
            'Eşleştirme sonra',
            getErrorMessage(pairErr, 'Kod şu an bağlanamadı. Partner sekmesinden tekrar deneyebilirsiniz.'),
          );
        }
      }

      await AsyncStorage.setItem('active_home_module', 'relationship');
      await goHome();
    } catch {
      Alert.alert('Hata', 'İlişki bilgileri kaydedilemedi.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <EditorialScreen
      kicker="Adım 2 / 2"
      title="Ortak alanınız"
      subtitle="İsteğe bağlı olarak özel tarihinizi ve partner kodunuzu ekleyin."
      keyboardAware
    >
      <IllustratedBanner
        image={AppImages.onboardPartner}
        kicker="Birlikte"
        title="Özel anlar ve notlar tek yerde"
        subtitle="Sayaçlar, ortak takvim ve küçük günlük dokunuşlar"
        height={152}
      />

      <RevealView delay={40} style={styles.fieldSection}>
        <Text style={[styles.fieldLabel, { color: colors.text }]}>Partnerinizin adı (isteğe bağlı)</Text>
        <View style={[styles.inputBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Ionicons name="person-outline" size={19} color={colors.primary} />
          <TextInput
            style={[styles.textInput, { color: colors.text }]}
            placeholder="Örn. Can, Eşim"
            placeholderTextColor={colors.textMuted}
            value={partnerName}
            onChangeText={setPartnerName}
          />
        </View>
      </RevealView>

      <RevealView delay={70} style={styles.fieldSection}>
        <Text style={[styles.fieldLabel, { color: colors.text }]}>Birliktelik başlangıç tarihi</Text>
        <Pressable
          style={[styles.dateCard, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={() => {
            triggerHaptic('selection');
            setShowDatePicker(true);
          }}
        >
          <Ionicons name="calendar-outline" size={19} color={colors.primary} />
          <Text style={[styles.dateText, { color: colors.text }]}>
            {startDate.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
          </Text>
          <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
        </Pressable>
        <Text style={[styles.fieldHint, { color: colors.textMuted }]}>
          Yıldönümü geri sayımı ve birlikte geçen gün sayısı bu tarihten hesaplanır.
        </Text>
      </RevealView>

      <RevealView delay={100} style={styles.fieldSection}>
        <Text style={[styles.fieldLabel, { color: colors.text }]}>Partner eşleştirme kodu (isteğe bağlı)</Text>
        <View style={[styles.inputBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Ionicons name="key-outline" size={19} color={colors.textMuted} />
          <TextInput
            style={[styles.textInput, { color: colors.text }]}
            placeholder="Örn. PS-9X2K4A"
            placeholderTextColor={colors.textMuted}
            value={partnerCode}
            onChangeText={setPartnerCode}
            autoCapitalize="characters"
            autoCorrect={false}
          />
        </View>
        <Text style={[styles.fieldHint, { color: colors.textMuted }]}>
          Partneriniz henüz üye değilse boş bırakıp daha sonra Partner sekmesinden bağlayabilirsiniz.
        </Text>
      </RevealView>

      <DatePickerModal
        visible={showDatePicker}
        onClose={() => setShowDatePicker(false)}
        onSelect={setStartDate}
        selectedDate={startDate}
        maxDate={new Date()}
        accentColor={colors.primary}
      />

      <SpringButton
        title="Başla"
        icon="checkmark-outline"
        onPress={handleContinue}
        loading={isLoading}
        disabled={isLoading}
      />

      <Pressable
        onPress={() => goHome()}
        style={styles.skipBtn}
        disabled={isLoading}
      >
        <Text style={[styles.skipText, { color: colors.textMuted }]}>Şimdi değil, sonra bağlarım</Text>
      </Pressable>
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  fieldSection: { marginBottom: 16 },
  fieldLabel: { fontFamily: Fonts.sansBold, fontSize: 13.5, marginBottom: 8 },
  fieldHint: { fontFamily: Fonts.sansRegular, fontSize: 12, lineHeight: 17, marginTop: 6 },
  dateCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  dateText: { flex: 1, fontFamily: Fonts.sansSemiBold, fontSize: 14.5 },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 52,
  },
  textInput: { flex: 1, fontFamily: Fonts.sansMedium, fontSize: 14.5 },
  skipBtn: { paddingVertical: 14, alignItems: 'center', marginTop: 4 },
  skipText: { fontFamily: Fonts.sansSemiBold, fontSize: 13.5 },
});
