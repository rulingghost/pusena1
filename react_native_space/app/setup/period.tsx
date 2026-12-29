import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '@/src/theme/useTheme';
import { Fonts } from '@/src/theme/typography';
import { AppImages } from '@/src/theme/images';
import { periodControllerSetup } from '@/src/api/generated/api';
import { useAuth } from '@/src/contexts/AuthContext';
import { DatePickerModal } from '@/src/components/DatePickerModal';
import { localDateKey } from '@/src/utils/dateOnly';
import { finishOnboarding } from '@/src/utils/onboarding';
import { isMaleUser } from '@/src/utils/gender';
import { EditorialScreen, IllustratedBanner } from '@/src/components/ScreenShell';
import { RevealView, SpringButton, triggerHaptic } from '@/src/components/MotionKit';

export default function PeriodSetupScreen() {
  const { colors } = useTheme();
  const { user, refreshUser } = useAuth();

  React.useEffect(() => {
    if (isMaleUser(user)) {
      router.replace('/tabs/home');
    }
  }, [user]);

  const [lastPeriod, setLastPeriod] = useState(new Date());
  const [cycleLength, setCycleLength] = useState(28);
  const [periodLength, setPeriodLength] = useState(5);
  const [isLoading, setIsLoading] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);

  const handleContinue = async () => {
    setIsLoading(true);
    try {
      await periodControllerSetup({
        lastPeriodStart: localDateKey(lastPeriod),
        cycleLength,
        periodLength,
      });

      await AsyncStorage.setItem('active_home_module', 'period');

      if (!user?.hasCompletedSetup) {
        await finishOnboarding(refreshUser);
      }
      router.replace('/tabs/home');
    } catch {
      Alert.alert('Hata', 'Regl bilgileri kaydedilemedi.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <EditorialScreen
      kicker="Son adım"
      title="Son regl tarihiniz"
      subtitle="Tahminler bu tarihe göre hazırlanır. Emin değilseniz yaklaşık bir gün seçebilirsiniz."
    >
      <IllustratedBanner
        image={AppImages.onboardCycle}
        kicker="Kişisel takvim"
        title="Döngünüzü kendi ritminizle takip edin"
        subtitle="İstediğiniz zaman tarih ve süre bilgilerini güncelleyebilirsiniz"
        height={150}
      />

      <RevealView delay={40} style={styles.fieldSection}>
        <Text style={[styles.fieldLabel, { color: colors.text }]}>Son regl başlangıç tarihi</Text>
        <Pressable
          style={[styles.dateCard, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={() => {
            triggerHaptic('selection');
            setShowDatePicker(true);
          }}
        >
          <View style={[styles.iconBox, { backgroundColor: colors.accentLight }]}>
            <Ionicons name="water-outline" size={20} color={colors.primary} />
          </View>
          <Text style={[styles.dateText, { color: colors.text }]}>
            {lastPeriod.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
          </Text>
          <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
        </Pressable>
      </RevealView>

      <RevealView delay={80} style={styles.stepperRow}>
        <View style={[styles.stepperBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.stepperLabel, { color: colors.textMuted }]}>Döngü süresi</Text>
          <Text style={[styles.stepperValue, { color: colors.text }]}>{cycleLength} gün</Text>
          <View style={styles.stepperBtns}>
            <Pressable
              style={[styles.stepBtn, { backgroundColor: colors.accentLight }]}
              onPress={() => {
                triggerHaptic('selection');
                setCycleLength(Math.max(20, cycleLength - 1));
              }}
            >
              <Ionicons name="remove" size={18} color={colors.primary} />
            </Pressable>
            <Pressable
              style={[styles.stepBtn, { backgroundColor: colors.accentLight }]}
              onPress={() => {
                triggerHaptic('selection');
                setCycleLength(Math.min(45, cycleLength + 1));
              }}
            >
              <Ionicons name="add" size={18} color={colors.primary} />
            </Pressable>
          </View>
        </View>

        <View style={[styles.stepperBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.stepperLabel, { color: colors.textMuted }]}>Kanama süresi</Text>
          <Text style={[styles.stepperValue, { color: colors.text }]}>{periodLength} gün</Text>
          <View style={styles.stepperBtns}>
            <Pressable
              style={[styles.stepBtn, { backgroundColor: colors.accentLight }]}
              onPress={() => {
                triggerHaptic('selection');
                setPeriodLength(Math.max(2, periodLength - 1));
              }}
            >
              <Ionicons name="remove" size={18} color={colors.primary} />
            </Pressable>
            <Pressable
              style={[styles.stepBtn, { backgroundColor: colors.accentLight }]}
              onPress={() => {
                triggerHaptic('selection');
                setPeriodLength(Math.min(10, periodLength + 1));
              }}
            >
              <Ionicons name="add" size={18} color={colors.primary} />
            </Pressable>
          </View>
        </View>
      </RevealView>

      <DatePickerModal
        visible={showDatePicker}
        onClose={() => setShowDatePicker(false)}
        onSelect={setLastPeriod}
        selectedDate={lastPeriod}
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
  fieldSection: { marginBottom: 16 },
  fieldLabel: { fontFamily: Fonts.sansBold, fontSize: 13.5, marginBottom: 8 },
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
  stepperRow: { flexDirection: 'row', gap: 12, marginBottom: 22 },
  stepperBox: {
    flex: 1,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
  },
  stepperLabel: { fontFamily: Fonts.sansMedium, fontSize: 12, marginBottom: 4 },
  stepperValue: { fontFamily: Fonts.serifSemiBold, fontSize: 22, marginBottom: 12 },
  stepperBtns: { flexDirection: 'row', gap: 10 },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
