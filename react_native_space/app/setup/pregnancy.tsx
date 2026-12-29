import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import { pregnancyControllerCreate } from '@/src/api/generated/api';
import { useAuth } from '@/src/contexts/AuthContext';
import { DatePickerModal } from '@/src/components/DatePickerModal';
import {
  calculatePregnancyProgress,
  DAY_MS,
  localDateKey,
  toCalendarUtc,
} from '@/src/utils/dateOnly';
import { finishOnboarding } from '@/src/utils/onboarding';
import { isMaleUser } from '@/src/utils/gender';
import { EditorialScreen, IllustratedBanner } from '@/src/components/ScreenShell';
import { RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

export default function PregnancySetupScreen() {
  const { colors } = useTheme();
  const { user, refreshUser } = useAuth();

  React.useEffect(() => {
    if (isMaleUser(user)) {
      router.replace('/tabs/home');
    }
  }, [user]);

  const [lmpDate, setLmpDate] = useState(new Date());
  const [isLoading, setIsLoading] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);

  const prog = calculatePregnancyProgress(lmpDate);
  const dueDate = new Date(toCalendarUtc(lmpDate).getTime() + 280 * DAY_MS);
  const currentWeek = prog.week;

  const handleContinue = async () => {
    setIsLoading(true);
    try {
      await pregnancyControllerCreate({
        lastMenstrualPeriod: localDateKey(lmpDate),
      });
      await AsyncStorage.setItem('active_home_module', 'pregnancy');
      if (!user?.hasCompletedSetup) {
        await finishOnboarding(refreshUser);
      }
      router.replace('/tabs/home');
    } catch {
      Alert.alert('Hata', 'Gebelik bilgileri kaydedilemedi.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <EditorialScreen
      kicker="Son adım"
      title="Son adet tarihiniz"
      subtitle="Hafta ve tahmini doğum günü bu bilgiye göre hesaplanır."
    >
      <IllustratedBanner
        image={AppImages.onboardPregnancy}
        kicker="Yeni başlangıç"
        title={`${currentWeek}. hafta gebelik`}
        subtitle={`Tahmini doğum: ${dueDate.toLocaleDateString('tr-TR', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })}`}
        height={164}
      />

      <RevealView delay={50} style={styles.fieldSection}>
        <Text style={[styles.fieldLabel, { color: colors.text }]}>Son adet tarihi (SAT)</Text>
        <Pressable
          style={[styles.dateCard, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={() => {
            triggerHaptic('selection');
            setShowDatePicker(true);
          }}
        >
          <View style={[styles.iconBox, { backgroundColor: colors.accentLight }]}>
            <Ionicons name="calendar-outline" size={20} color={colors.primary} />
          </View>
          <Text style={[styles.dateText, { color: colors.text }]}>
            {lmpDate.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
          </Text>
          <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
        </Pressable>
        <Text style={[styles.fieldHint, { color: colors.textMuted }]}>
          Hekiminizin belirlediği farklı bir tarih varsa kurulum sonrası ayarlardan düzenleyebilirsiniz.
        </Text>
      </RevealView>

      <DatePickerModal
        visible={showDatePicker}
        onClose={() => setShowDatePicker(false)}
        onSelect={setLmpDate}
        selectedDate={lmpDate}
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
    </EditorialScreen>
  );
}

const styles = StyleSheet.create({
  fieldSection: { marginBottom: 22 },
  fieldLabel: { fontFamily: Fonts.sansBold, fontSize: 13.5, marginBottom: 8 },
  fieldHint: { fontFamily: Fonts.sansRegular, fontSize: 12, lineHeight: 17, marginTop: 8 },
  dateCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 18,
    padding: 13,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateText: { flex: 1, fontFamily: Fonts.sansSemiBold, fontSize: 15 },
});
